#!/usr/bin/env python3
"""Appui long (écran / souris) → /lovelace/ecranmural — lecture evdev, reconnexion auto."""
from __future__ import annotations

import errno
import os
import select
import subprocess
import time
from pathlib import Path

from evdev import InputDevice, ecodes, list_devices

HOME = Path.home()
CONF = HOME / ".config/ha-kiosk.env"
GO = HOME / "bin/kiosk-longpress-go-ecranmural.sh"
LOG = HOME / "kiosk.log"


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
    """Évite le doublon ILITEK Touch + ILITEK Mouse (même silicium)."""
    raw: list[InputDevice] = []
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
        is_ptr = ecodes.BTN_LEFT in keys
        if is_touch or is_ptr or "ilitek" in name:
            raw.append(dev)

    touch = [d for d in raw if ecodes.BTN_TOUCH in d.capabilities().get(ecodes.EV_KEY, [])]
    if touch:
        # Un seul périphérique tactile (évite double déclenchement / conflit)
        touch.sort(key=lambda d: d.path)
        return [touch[0]]

    return raw[:1] if raw else []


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
        self.x = 0
        self.y = 0
        self.fired = False


def log_line(msg: str) -> None:
    try:
        with LOG.open("a", encoding="utf-8") as f:
            f.write(msg + "\n")
    except OSError:
        pass


_last_go = 0.0


def trigger_go(home_path: str, now: float) -> bool:
    global _last_go
    if now - _last_go < 2.0:
        return False
    if not GO.is_file():
        return False
    _last_go = now
    subprocess.Popen(
        [str(GO), home_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    return True


def open_session(long_s: float, home_path: str, move_tol: int) -> None:
    devices = pick_devices()
    if not devices:
        time.sleep(2.0)
        return

    tracks = {dev.fd: PressTrack() for dev in devices}
    fds = {dev.fd: dev for dev in devices}

    while True:
        try:
            r, _, _ = select.select(list(fds.keys()), [], [], 0.05)
        except OSError:
            break
        now = time.monotonic()
        stale: list[int] = []

        for fd in r:
            dev = fds[fd]
            track = tracks[fd]
            try:
                events = dev.read()
            except OSError as e:
                if e.errno in (errno.ENODEV, errno.ENOENT, errno.EIO):
                    stale.append(fd)
                    continue
                raise
            for event in events:
                handle_event(event, track, now, long_s, home_path, move_tol)

        now = time.monotonic()
        for fd, track in list(tracks.items()):
            if track.active and not track.fired and (now - track.t0) >= long_s:
                if do_fire(track, home_path, now):
                    pass

        for fd in stale:
            fds.pop(fd, None)
            tracks.pop(fd, None)
        if stale:
            break


def handle_event(
    event,
    track: PressTrack,
    now: float,
    long_s: float,
    home_path: str,
    move_tol: int,
) -> None:
    if event.type == ecodes.EV_KEY and event.code in (
        ecodes.BTN_TOUCH,
        ecodes.BTN_LEFT,
        ecodes.BTN_RIGHT,
    ):
        if event.value == 1:
            track.reset()
            track.active = True
            track.t0 = now
        elif event.value == 0:
            if track.active and not track.fired and (now - track.t0) >= long_s:
                do_fire(track, home_path, now)
            else:
                track.reset()
        return

    if not track.active or track.fired:
        return

    if event.type == ecodes.EV_ABS and event.code in (
        ecodes.ABS_X,
        ecodes.ABS_Y,
        ecodes.ABS_MT_POSITION_X,
        ecodes.ABS_MT_POSITION_Y,
    ):
        if event.code in (ecodes.ABS_X, ecodes.ABS_MT_POSITION_X):
            if track.x and abs(event.value - track.x) > move_tol:
                track.reset()
                return
            track.x = event.value
        else:
            if track.y and abs(event.value - track.y) > move_tol:
                track.reset()
                return
            track.y = event.value


def do_fire(track: PressTrack, home_path: str, now: float) -> bool:
    if track.fired:
        return False
    track.fired = True
    if trigger_go(home_path, now):
        log_line(f"longpress-daemon: déclenché → {home_path}")
        track.reset()
        return True
    track.fired = False
    return False


def main() -> None:
    long_ms, home_path = load_config()
    long_s = long_ms / 1000.0
    move_tol = int(os.environ.get("KIOSK_LONGPRESS_MOVE_PX", "50"))
    log_line(f"longpress-daemon: démarrage (seuil={long_ms}ms)")

    while True:
        try:
            open_session(long_s, home_path, move_tol)
        except Exception as exc:  # noqa: BLE001
            log_line(f"longpress-daemon: session erreur {exc!r}")
        time.sleep(1.0)


if __name__ == "__main__":
    main()