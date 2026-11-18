#!/usr/bin/env python3
"""Preuve pinch ecranmural : transform CSS + CDP 2-doigt (proche panneau ILITEK)."""
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

BIN = Path.home() / "bin"
GRIM = "/tmp/kiosk-proof-mural-pinch.png"


def page():
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=8).read())
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


def cdp_eval(ws, eid: int, expr: str):
    ws.send(json.dumps({"id": eid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == eid:
            return r.get("result", {}).get("result", {}).get("value")


def read_visual() -> dict:
    pg = page()
    if not pg:
        return {}
    ws = websocket.create_connection(pg["webSocketDebuggerUrl"], timeout=15)
    val = cdp_eval(
        ws,
        1,
        "({s:window.__kioskMuralScale,pinch:window.__kioskMuralPinchVer,t:getComputedStyle(document.documentElement).transform,radar:!!window.__kioskHaRadarTouch})",
    )
    ws.close()
    return val or {}


def cdp_pinch(cx: int, cy: int, d0: int, d1: int) -> None:
    pg = page()
    ws = websocket.create_connection(pg["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(20)
    mid = 1
    for typ, half in (("touchStart", d0), ("touchMove", d1), ("touchEnd", 0)):
        pts = []
        if typ != "touchEnd":
            pts = [
                {"x": cx - half, "y": cy, "id": 1, "radiusX": 14, "radiusY": 14},
                {"x": cx + half, "y": cy, "id": 2, "radiusX": 14, "radiusY": 14},
            ]
        ws.send(json.dumps({"id": mid, "method": "Input.dispatchTouchEvent", "params": {"type": typ, "touchPoints": pts}}))
        while json.loads(ws.recv()).get("id") != mid:
            pass
        mid += 1
    ws.close()


def main() -> int:
    subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), "/lovelace/ecranmural"], check=False)
    time.sleep(6)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ecranmural-pinch.py")], check=False)
    time.sleep(0.3)
    before = read_visual()
    subprocess.run(["grim", GRIM], env={**os.environ, "WAYLAND_DISPLAY": "wayland-1"}, check=False)

    cdp_pinch(960, 540, 50, 140)
    time.sleep(0.6)
    mid = read_visual()
    cdp_pinch(960, 540, 140, 50)
    time.sleep(0.6)
    after = read_visual()

    t0, t1, t2 = (before.get("t"), mid.get("t"), after.get("t"))
    changed = t0 != t1 or t1 != t2 or (mid.get("s") or 1) != (before.get("s") or 1)
    out = {
        "before": before,
        "mid": mid,
        "after": after,
        "ok": before.get("pinch") == 3 and not after.get("radar") and changed,
        "grim": Path(GRIM).is_file(),
    }
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())