#!/usr/bin/env python3
"""Connexion Bluetooth Pi → enceinte Bose et bascule sortie audio PipeWire."""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import time

MAC = os.environ.get("KIOSK_BT_BOSE_MAC", "4C:87:5D:4B:71:BD")
HDMI_SINK = os.environ.get(
    "KIOSK_HDMI_SINK",
    "alsa_output.platform-107c701400.hdmi.hdmi-stereo",
)
CONNECT_WAIT = int(os.environ.get("KIOSK_BT_CONNECT_WAIT", "35"))
CONNECT_RETRIES = int(os.environ.get("KIOSK_BT_CONNECT_RETRIES", "3"))
DEFAULT_BT_VOLUME = int(os.environ.get("KIOSK_BT_DEFAULT_VOLUME", "80"))
WANT_BT_FLAG = os.path.expanduser("~/.cache/kiosk-want-bt-bose")
_AUDIO_SCRIPT = os.path.expanduser("~/bin/kiosk-audio-status.py")


def _run(argv: list[str], timeout: int = 30) -> tuple[int, str]:
    try:
        out = subprocess.check_output(
            argv,
            text=True,
            timeout=timeout,
            stderr=subprocess.STDOUT,
        )
        return 0, out
    except subprocess.CalledProcessError as e:
        return e.returncode, (e.output or str(e))
    except (subprocess.TimeoutExpired, OSError) as e:
        return 1, str(e)


def _bt_connected() -> bool:
    code, out = _run(["bluetoothctl", "info", MAC], timeout=8)
    if code != 0:
        return False
    return bool(re.search(r"Connected:\s*yes", out, re.I))


def _find_bt_sink() -> str:
    code, out = _run(["pactl", "list", "sinks", "short"], timeout=5)
    if code != 0:
        return ""
    mac_slug = MAC.replace(":", "_")
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) < 2:
            continue
        name = parts[1]
        if "bluez_output" in name and mac_slug in name:
            return name
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) >= 2 and "bluez_output" in parts[1]:
            return parts[1]
    return ""


def _hdmi_sink() -> str:
    code, out = _run(["pactl", "list", "sinks", "short"], timeout=5)
    if code != 0:
        return HDMI_SINK
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) >= 2 and HDMI_SINK in parts[1]:
            return parts[1]
        if len(parts) >= 2 and "hdmi" in parts[1].lower():
            return parts[1]
    return HDMI_SINK


def _set_want_bt(enabled: bool) -> None:
    flag_dir = os.path.dirname(WANT_BT_FLAG)
    if flag_dir:
        os.makedirs(flag_dir, exist_ok=True)
    if enabled:
        with open(WANT_BT_FLAG, "w", encoding="utf-8") as f:
            f.write("1\n")
    elif os.path.isfile(WANT_BT_FLAG):
        os.remove(WANT_BT_FLAG)


def _apply_bt_volume(percent: int | None = None) -> int:
    pct = DEFAULT_BT_VOLUME if percent is None else max(0, min(100, int(percent)))
    if not os.path.isfile(_AUDIO_SCRIPT):
        return pct
    subprocess.run(
        ["python3", _AUDIO_SCRIPT, "set", str(pct), "bluetooth"],
        check=False,
        timeout=10,
    )
    return pct


def _move_streams_to(sink: str) -> None:
    code, out = _run(["pactl", "list", "sink-inputs", "short"], timeout=5)
    if code != 0:
        return
    for line in out.splitlines():
        parts = line.split("\t")
        if not parts:
            continue
        stream_id = parts[0].strip()
        if stream_id.isdigit():
            subprocess.run(
                ["pactl", "move-sink-input", stream_id, sink],
                check=False,
                timeout=4,
            )


def status() -> dict:
    bt_sink = _find_bt_sink()
    default = ""
    code, out = _run(["pactl", "get-default-sink"], timeout=4)
    if code == 0:
        default = out.strip()
    audio = {}
    try:
        audio = json.loads(
            subprocess.check_output(
                ["python3", os.path.expanduser("~/bin/kiosk-audio-status.py")],
                text=True,
                timeout=6,
            )
        )
    except (subprocess.SubprocessError, json.JSONDecodeError):
        pass
    bt_volume_percent = 0
    if bt_sink:
        try:
            vol = subprocess.check_output(
                ["pactl", "get-sink-volume", bt_sink],
                text=True,
                timeout=4,
            )
            m = re.search(r"(\d+)%", vol)
            bt_volume_percent = int(m.group(1)) if m else 0
        except (subprocess.SubprocessError, ValueError):
            pass
    return {
        "ok": True,
        "mac": MAC,
        "bluetooth_connected": _bt_connected(),
        "bluetooth_routed": bool(bt_sink and default == bt_sink),
        "bt_sink": bt_sink,
        "bt_volume_percent": bt_volume_percent,
        "default_sink": default,
        "hdmi_sink": _hdmi_sink(),
        "audio": audio,
    }


def _connect_bt() -> tuple[bool, str]:
    _run(["bluetoothctl", "trust", MAC], timeout=5)
    last_out = ""
    for attempt in range(1, CONNECT_RETRIES + 1):
        if _bt_connected():
            return True, ""
        code, out = _run(["bluetoothctl", "connect", MAC], timeout=50)
        last_out = out
        if code == 0 or "Already connected" in out or _bt_connected():
            return True, out[-200:]
        time.sleep(min(4 * attempt, 12))
    return False, last_out[-400:]


def enable(volume_percent: int | None = None) -> dict:
    _set_want_bt(True)
    ok, detail = _connect_bt()
    if not ok:
        return {"ok": False, "error": "bt_connect_failed", "detail": detail}

    bt_sink = ""
    deadline = time.time() + CONNECT_WAIT
    while time.time() < deadline:
        bt_sink = _find_bt_sink()
        if bt_sink:
            break
        time.sleep(0.5)

    if not bt_sink:
        return {"ok": False, "error": "bt_sink_missing", "connected": _bt_connected()}

    subprocess.run(["pactl", "set-default-sink", bt_sink], check=False, timeout=5)
    subprocess.run(["pactl", "set-sink-mute", bt_sink, "0"], check=False, timeout=4)
    _move_streams_to(bt_sink)
    subprocess.run(["pactl", "set-sink-mute", "@DEFAULT_SINK@", "0"], check=False, timeout=4)
    vol = _apply_bt_volume(volume_percent)
    hdmi = _hdmi_sink()
    subprocess.run(["pactl", "set-sink-volume", hdmi, "25%"], check=False, timeout=4)
    subprocess.run(["pactl", "set-sink-mute", hdmi, "0"], check=False, timeout=4)

    st = status()
    st["action"] = "enable"
    st["volume_applied"] = vol
    st["ok"] = st.get("bluetooth_routed", False)
    return st


def reroute() -> dict:
    if not os.path.isfile(WANT_BT_FLAG):
        st = status()
        st.update({"ok": False, "error": "bt_not_wanted", "action": "reroute"})
        return st
    if not _bt_connected():
        return enable()
    bt_sink = _find_bt_sink()
    if not bt_sink:
        return enable()
    subprocess.run(["pactl", "set-default-sink", bt_sink], check=False, timeout=5)
    subprocess.run(["pactl", "set-sink-mute", bt_sink, "0"], check=False, timeout=4)
    _move_streams_to(bt_sink)
    _apply_bt_volume(None)
    hdmi = _hdmi_sink()
    subprocess.run(["pactl", "set-sink-volume", hdmi, "25%"], check=False, timeout=4)
    subprocess.run(["pactl", "set-sink-mute", hdmi, "0"], check=False, timeout=4)
    st = status()
    st["action"] = "reroute"
    st["ok"] = st.get("bluetooth_routed", False)
    return st


def disable() -> dict:
    _set_want_bt(False)
    hdmi = _hdmi_sink()
    subprocess.run(["pactl", "set-default-sink", hdmi], check=False, timeout=5)
    subprocess.run(["pactl", "set-sink-mute", hdmi, "0"], check=False, timeout=4)
    subprocess.run(["pactl", "set-sink-volume", hdmi, "85%"], check=False, timeout=4)
    _move_streams_to(hdmi)
    _audio_script = os.path.expanduser("~/bin/kiosk-audio-status.py")
    if os.path.isfile(_audio_script):
        subprocess.run(
            ["python3", _audio_script, "set", "85", "hdmi"],
            check=False,
            timeout=8,
        )
    st = status()
    st["action"] = "disable"
    st["ok"] = st.get("default_sink") == hdmi or "hdmi" in (st.get("default_sink") or "")
    return st


def main() -> None:
    cmd = (sys.argv[1] if len(sys.argv) > 1 else "status").lower()
    if cmd in ("status", "get"):
        print(json.dumps(status(), ensure_ascii=False))
        return
    if cmd in ("enable", "on", "1", "true", "connect"):
        vol = int(sys.argv[2]) if len(sys.argv) > 2 and str(sys.argv[2]).isdigit() else None
        print(json.dumps(enable(vol), ensure_ascii=False))
        return
    if cmd in ("disable", "off", "0", "false", "disconnect"):
        print(json.dumps(disable(), ensure_ascii=False))
        return
    if cmd in ("reroute", "refresh"):
        print(json.dumps(reroute(), ensure_ascii=False))
        return
    if cmd == "apply":
        raw = sys.stdin.read().strip()
        try:
            data = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            data = {}
        enabled = data.get("enabled") in (True, "true", "1", 1, "on", "yes")
        vol_raw = data.get("volume_percent", data.get("volume"))
        vol = int(vol_raw) if vol_raw is not None else None
        print(
            json.dumps(enable(vol) if enabled else disable(), ensure_ascii=False)
        )
        return
    print(json.dumps({"ok": False, "error": "unknown_command"}, ensure_ascii=False))


if __name__ == "__main__":
    main()