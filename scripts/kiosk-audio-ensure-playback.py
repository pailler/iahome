#!/usr/bin/env python3
"""Réactive le son PipeWire (flux Chromium). Mode Bose : BT uniquement, pas la tablette."""
from __future__ import annotations

import json
import os
import subprocess
import sys

WANT_BT = os.path.expanduser("~/.cache/kiosk-want-bt-bose")
_BT_SCRIPT = os.path.expanduser("~/bin/kiosk-bluetooth-bose.py")
_TABLET_SINK = os.environ.get(
    "KIOSK_TABLET_SINK",
    os.environ.get(
        "KIOSK_HDMI_SINK",
        "alsa_output.platform-107c701400.hdmi.hdmi-stereo",
    ),
)


def _run(argv: list[str], timeout: int = 6) -> str:
    try:
        return subprocess.check_output(argv, text=True, timeout=timeout, stderr=subprocess.STDOUT)
    except (subprocess.SubprocessError, FileNotFoundError) as e:
        return str(e)


def ensure_tablet(volume_percent: int = 85) -> None:
    pct = max(10, min(100, int(volume_percent)))
    sink = _TABLET_SINK
    short = _run(["pactl", "list", "sinks", "short"])
    for line in short.splitlines():
        parts = line.split("\t")
        if len(parts) >= 2 and "bluez" not in parts[1]:
            if _TABLET_SINK in parts[1] or "hdmi" in parts[1].lower() or "i2s" in parts[1].lower():
                sink = parts[1]
                break
    subprocess.run(["pactl", "set-sink-mute", sink, "0"], check=False, timeout=4)
    subprocess.run(["pactl", "set-sink-volume", sink, f"{pct}%"], check=False, timeout=4)


def ensure_chromium_streams() -> int:
    n = 0
    short = _run(["pactl", "list", "sink-inputs", "short"])
    for line in short.splitlines():
        parts = line.split("\t")
        if not parts or not parts[0].isdigit():
            continue
        sid = parts[0]
        subprocess.run(
            ["pactl", "set-sink-input-mute", sid, "0"],
            check=False,
            timeout=4,
        )
        subprocess.run(
            ["pactl", "set-sink-input-volume", sid, "100%"],
            check=False,
            timeout=4,
        )
        n += 1
    return n


def ensure_bluetooth() -> dict | None:
    if not os.path.isfile(WANT_BT):
        return None
    if not os.path.isfile(_BT_SCRIPT):
        return {"ok": False, "error": "bt_script_missing"}
    try:
        out = subprocess.check_output(
            ["python3", _BT_SCRIPT, "reroute"],
            text=True,
            timeout=90,
        ).strip()
        if not out:
            return None
        for line in reversed(out.splitlines()):
            line = line.strip()
            if line.startswith("{"):
                return json.loads(line)
        return json.loads(out.splitlines()[-1])
    except (subprocess.SubprocessError, json.JSONDecodeError):
        return {"ok": False, "error": "reroute_failed"}


def main() -> int:
    mode = (sys.argv[1] if len(sys.argv) > 1 else "all").lower()
    vol = int(sys.argv[2]) if len(sys.argv) > 2 and str(sys.argv[2]).isdigit() else 85
    want_bt = os.path.isfile(WANT_BT)
    result: dict = {"ok": True, "want_bluetooth": want_bt}

    tablet_modes = ("all", "hdmi", "tablet", "local", "mur", "default")
    if mode in tablet_modes and not want_bt:
        ensure_tablet(vol)
        subprocess.run(
            ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "0"],
            check=False,
            timeout=4,
        )
        result["tablet_volume"] = vol
    elif mode in tablet_modes and want_bt:
        result["tablet_volume_skipped"] = "bluetooth_only"

    if mode in ("all", "streams", "chromium", "bt", "bluetooth"):
        result["streams_touched"] = ensure_chromium_streams()

    if mode in ("all", "bt", "bluetooth") and want_bt:
        bt = ensure_bluetooth()
        if bt is not None:
            result["bluetooth"] = bt

    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())