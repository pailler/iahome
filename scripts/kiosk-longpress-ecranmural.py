#!/usr/bin/env python3
"""Appui long (écran / souris) → /lovelace/ecranmural — lecture evdev globale."""
from __future__ import annotations

import os
import select
import subprocess
import time
from pathlib import Path

from evdev import InputDevice, ecodes, list_devices

HOME = Path.home()
CONF = HOME / ".config/ha-kiosk.env"
GO = HOME / "bin/kiosk-longpress-go-ecranmural.sh"


def load_config() -> tuple[int, str]:
    long_ms = 900
    home = "/lovelace/ecranmural"
    if CONF.is_file():
        for raw in CONF.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw.strip()
            if line.startswith("KIOSK_LONGPRESS_MS="):
                try:
                    long_ms = max(400, int(line.split("=", 1)[1].strip()))
                except ValueError:
                    pass
            if line.startswith("KIOSK_LOVELACE_PATH="):
                val = line.split("=", 1)[1].strip()
                if val:
                    home = val
    return long_ms, home


def pick_devices() -> list[InputDevice]:
    out: list[InputDevice] = []
    for path in list_devices():
        try:
            dev = InputDevice(path)
        except (OSError, PermissionError):
            continue
        caps = dev.capabilities()
        keys = caps.get(ecodes.EV_KEY, [])
        abs_ = caps.get(ecodes.EV_ABS, [])
        name = (dev.name or "").lower()
        is_touch = ecodes.BTN_TOUCH in keys or ecodes.ABS_MT_POSITION_X in abs_
        is_ptr = ecodes.BTN_LEFT in keys or "mouse" in name or "ilitek" in name
        if is_touch or is_ptr:
            out.append(dev)
    return out


class PressTrack:
    __slots__ = ("active", "t0", "x", "y", "fired")

    def __init__(self) -> None:
        self.active = False
        self.t0 = 0.0
        self.x = 0
        self.y = 0
        self.fired = False

    def reset(self) -> None:
        self.active = False
        self.t0 = 0.0
        self.fired = False


def main() -> None:
    long_ms, home_path = load_config()
    long_s = long_ms / 1000.0
    move_tol = int(os.environ.get("KIOSK_LONGPRESS_MOVE_PX", "50"))
    devices = pick_devices()
    if not devices:
        raise SystemExit("aucun périphérique tactile/souris evdev")

    tracks = {dev.fd: PressTrack() for dev in devices}
    fds = {dev.fd: dev for dev in devices}

    last_fire = 0.0

    while True:
        r, _, _ = select.select(list(fds.keys()), [], [], 0.05)
        now = time.monotonic()
        for fd in r:
            dev = fds[fd]
            track = tracks[fd]
            for event in dev.read():
                if event.type == ecodes.EV_KEY and event.code in (
                    ecodes.BTN_TOUCH,
                    ecodes.BTN_LEFT,
                    ecodes.BTN_RIGHT,
                ):
                    if event.value == 1:
                        track.active = True
                        track.t0 = now
                        track.fired = False
                    elif event.value == 0 and track.active:
                        if not track.fired and (now - track.t0) >= long_s:
                            if fire(home_path, now, last_fire):
                                last_fire = now
                        track.reset()
                elif event.type == ecodes.EV_ABS and track.active:
                    if event.code in (
                        ecodes.ABS_X,
                        ecodes.ABS_Y,
                        ecodes.ABS_MT_POSITION_X,
                        ecodes.ABS_MT_POSITION_Y,
                    ):
                        if event.code in (ecodes.ABS_X, ecodes.ABS_MT_POSITION_X):
                            if track.x and abs(event.value - track.x) > move_tol:
                                track.reset()
                                continue
                            track.x = event.value
                        else:
                            if track.y and abs(event.value - track.y) > move_tol:
                                track.reset()
                                continue
                            track.y = event.value
                elif event.type == ecodes.EV_SYN and track.active and not track.fired:
                    if (now - track.t0) >= long_s:
                        track.fired = True
                        if fire(home_path, now, last_fire):
                            last_fire = now

        for fd, track in tracks.items():
            if track.active and not track.fired and (now - track.t0) >= long_s:
                track.fired = True
                if fire(home_path, now, last_fire):
                    last_fire = now


def fire(home_path: str, now: float, last_fire: float) -> bool:
    if now - last_fire < 2.0:
        return False
    if not GO.is_file():
        return False
    subprocess.Popen(
        [str(GO), home_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    return True


if __name__ == "__main__":
    main()