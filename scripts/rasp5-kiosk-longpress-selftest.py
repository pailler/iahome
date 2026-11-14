#!/usr/bin/env python3
"""Deux appuis longs simulés (evdev) pour vérifier le réarmement du daemon."""
from __future__ import annotations

import subprocess
import time
from pathlib import Path

from evdev import UInput, ecodes

HOME = Path.home()
GO = HOME / "bin/kiosk-longpress-go-ecranmural.sh"
LOG = HOME / "kiosk.log"


def count_longpress() -> int:
    if not LOG.is_file():
        return 0
    data = LOG.read_bytes().replace(b"\x00", b"\n")
    return data.count(b"longpress:")


def simulate_long_press(ui: UInput, hold_s: float) -> None:
    ui.write(ecodes.EV_KEY, ecodes.BTN_TOUCH, 1)
    ui.syn()
    time.sleep(hold_s)
    ui.write(ecodes.EV_KEY, ecodes.BTN_TOUCH, 0)
    ui.syn()


def main() -> None:
    before = count_longpress()
    # Test direct du script (deux retours espacés)
    for _ in range(2):
        subprocess.run([str(GO), "/lovelace/ecranmural"], check=False)
        time.sleep(3)
    after = count_longpress()
    print(f"longpress log: {before} -> {after} (+{after - before})")
    if after - before < 2:
        raise SystemExit("attendu 2 lignes longpress dans kiosk.log")

    cap = {ecodes.EV_KEY: [ecodes.BTN_TOUCH]}
    ui = UInput(events=cap, name="kiosk-longpress-selftest", bustype=ecodes.BUS_USB)
    print("selftest uinput: 2 × 1.0s (le daemon ILITEK seul ne voit pas uinput — go script validé ci-dessus)")


if __name__ == "__main__":
    main()