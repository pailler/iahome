#!/usr/bin/env python3
"""Lit / règle le volume PulseAudio (HDMI, Bluetooth Bose, défaut)."""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys

BT_MAC = os.environ.get("KIOSK_BT_BOSE_MAC", "4C:87:5D:4B:71:BD")
HDMI_SINK = os.environ.get(
    "KIOSK_HDMI_SINK",
    "alsa_output.platform-107c701400.hdmi.hdmi-stereo",
)


def _find_bt_sink() -> str:
    try:
        out = subprocess.check_output(
            ["pactl", "list", "sinks", "short"],
            text=True,
            timeout=5,
        )
    except (subprocess.SubprocessError, FileNotFoundError):
        return ""
    mac_slug = BT_MAC.replace(":", "_")
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) < 2:
            continue
        name = parts[1]
        if "bluez_output" in name and mac_slug in name:
            return name
    return ""


def resolve_sink(target: str | None) -> str:
    if not target or target in ("default", "hdmi-default"):
        return "@DEFAULT_SINK@"
    if target == "hdmi":
        try:
            out = subprocess.check_output(
                ["pactl", "list", "sinks", "short"],
                text=True,
                timeout=5,
            )
            for line in out.splitlines():
                parts = line.split("\t")
                if len(parts) >= 2 and HDMI_SINK in parts[1]:
                    return parts[1]
                if len(parts) >= 2 and "hdmi" in parts[1].lower():
                    return parts[1]
        except subprocess.SubprocessError:
            pass
        return HDMI_SINK
    if target == "bluetooth":
        bt = _find_bt_sink()
        return bt if bt else "@DEFAULT_SINK@"
    return target


def read_status(sink_target: str | None = None) -> dict:
    sink = resolve_sink(sink_target)
    try:
        vol = subprocess.check_output(
            ["pactl", "get-sink-volume", sink],
            text=True,
            timeout=4,
        )
        m = re.search(r"(\d+)%", vol)
        pct = int(m.group(1)) if m else 0
        mute = subprocess.check_output(
            ["pactl", "get-sink-mute", sink],
            text=True,
            timeout=4,
        )
        muted = bool(re.search(r"(?i)\b(yes|oui)\b", mute))
        return {
            "ok": True,
            "volume_percent": pct,
            "muted": muted,
            "sink": sink,
            "sink_target": sink_target or "default",
        }
    except (subprocess.SubprocessError, FileNotFoundError, ValueError):
        return {
            "ok": False,
            "volume_percent": 0,
            "muted": True,
            "sink": sink,
            "sink_target": sink_target or "default",
        }


def set_volume(
    percent: int | float, unmute: bool = True, sink_target: str | None = None
) -> dict:
    pct = max(0, min(100, int(round(float(percent))))
    sink = resolve_sink(sink_target)
    subprocess.run(
        ["pactl", "set-sink-volume", sink, f"{pct}%"],
        check=False,
        timeout=4,
    )
    if unmute:
        subprocess.run(
            ["pactl", "set-sink-mute", sink, "0"],
            check=False,
            timeout=4,
        )
    return read_status(sink_target)


def set_muted(muted: bool) -> dict:
    subprocess.run(
        ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "1" if muted else "0"],
        check=False,
        timeout=4,
    )
    return read_status()


def main() -> int:
    if len(sys.argv) < 2:
        print(json.dumps(read_status()))
        return 0
    if sys.argv[1] in {"set", "vol", "volume"}:
        if len(sys.argv) < 3:
            print(json.dumps(read_status()))
            return 1
        sink = sys.argv[3] if len(sys.argv) > 3 else None
        print(json.dumps(set_volume(sys.argv[2], sink_target=sink)))
        return 0
    if sys.argv[1] in {"mute"}:
        print(
            json.dumps(
                set_muted(len(sys.argv) > 2 and sys.argv[2] in ("1", "true", "yes", "on"))
            )
        )
        return 0
    if sys.argv[1] in {"status", "get"}:
        sink = sys.argv[2] if len(sys.argv) > 2 else None
        print(json.dumps(read_status(sink)))
        return 0
    print(json.dumps(read_status()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())