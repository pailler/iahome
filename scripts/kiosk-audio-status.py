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


def _wpctl_set_volume(sink_name: str, percent: int) -> None:
    """Force le volume côté WirePlumber (AVRCP / HW_VOLUME_CTRL sur Bose)."""
    pct = max(0, min(100, int(percent)))
    vol = f"{pct / 100:.4f}".rstrip("0").rstrip(".") or "0"
    wp_id = ""
    if sink_name and not sink_name.startswith("@"):
        try:
            status = subprocess.check_output(
                ["wpctl", "status"],
                text=True,
                timeout=6,
            )
            for line in status.splitlines():
                if sink_name in line or "musique Bose" in line:
                    m = re.search(r"\*\s+(\d+)\.", line)
                    if m:
                        wp_id = m.group(1)
                        break
        except (subprocess.SubprocessError, FileNotFoundError):
            pass
    target = wp_id or "@DEFAULT_AUDIO_SINK@"
    subprocess.run(
        ["wpctl", "set-volume", target, vol],
        check=False,
        timeout=5,
    )


def _normalize_sink_input_volumes(sink_name: str) -> None:
    """Évite un volume par flux (Chromium) qui masque le réglage du sink Bluetooth."""
    if not sink_name or sink_name.startswith("@"):
        return
    try:
        short = subprocess.check_output(
            ["pactl", "list", "sink-inputs", "short"],
            text=True,
            timeout=5,
        )
    except (subprocess.SubprocessError, FileNotFoundError):
        return
    for line in short.splitlines():
        parts = line.split("\t")
        if len(parts) >= 3 and parts[2] == sink_name and parts[0].isdigit():
            subprocess.run(
                ["pactl", "set-sink-input-volume", parts[0], "100%"],
                check=False,
                timeout=4,
            )


def set_volume(
    percent: int | float, unmute: bool = True, sink_target: str | None = None
) -> dict:
    pct = max(0, min(100, int(round(float(percent)))))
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
    resolved = sink if not sink.startswith("@") else resolve_sink(sink_target)
    if resolved and not resolved.startswith("@"):
        _normalize_sink_input_volumes(resolved)
    if (sink_target or "").lower() == "bluetooth" or (
        resolved and "bluez_output" in resolved
    ):
        _wpctl_set_volume(resolved or "", pct)
    return read_status(sink_target)


def set_muted(muted: bool, sink_target: str | None = None) -> dict:
    sink = resolve_sink(sink_target)
    subprocess.run(
        ["pactl", "set-sink-mute", sink, "1" if muted else "0"],
        check=False,
        timeout=4,
    )
    return read_status(sink_target)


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
        muted = len(sys.argv) > 2 and sys.argv[2] in ("1", "true", "yes", "on")
        sink = sys.argv[3] if len(sys.argv) > 3 else None
        print(json.dumps(set_muted(muted, sink_target=sink)))
        return 0
    if sys.argv[1] in {"status", "get"}:
        sink = sys.argv[2] if len(sys.argv) > 2 else None
        print(json.dumps(read_status(sink)))
        return 0
    print(json.dumps(read_status()))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())