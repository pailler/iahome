#!/usr/bin/env python3
"""Preuve : clic CDP zone maison → /lovelace/ecranmural."""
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
MEDIA_PROOF = "/tmp/kiosk-proof-maison.png"
# 64×64 bouton : top 8px right 8px sur mur 1920×1080
HOME_BTN_X = 1880
HOME_BTN_Y = 40


def ha_path() -> str:
    try:
        return subprocess.check_output([str(BIN / "kiosk-chromium-ha-current-path.sh")], text=True, timeout=5).strip()
    except subprocess.CalledProcessError:
        return ""


def cdp_page():
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=8).read())
    return next(
        (
            p
            for p in pages
            if p.get("type") == "page"
            and (p.get("url", "").startswith("http") or p.get("title") == "Home Assistant")
        ),
        None,
    )


def click_home(ws) -> None:
    x, y = HOME_BTN_X, HOME_BTN_Y

    def recv_id(eid: int):
        deadline = time.time() + 15
        while time.time() < deadline:
            r = json.loads(ws.recv())
            if r.get("id") == eid:
                return r
        raise TimeoutError("cdp recv")

    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": (
                        "(() => { const b=document.getElementById('kiosk-accueil-btn'); "
                        "if(!b) return null; const r=b.getBoundingClientRect(); "
                        "return {x:Math.floor(r.left+r.width/2),y:Math.floor(r.top+r.height/2),"
                        "w:r.width,h:r.height}; })()"
                    ),
                    "returnByValue": True,
                    "timeout": 4000,
                },
            }
        )
    )
    hit = recv_id(1).get("result", {}).get("result", {}).get("value")
    if hit:
        x, y = int(hit["x"]), int(hit["y"])

    mid = 2
    for ev in ("mousePressed", "mouseReleased"):
        ws.send(
            json.dumps(
                {
                    "id": mid,
                    "method": "Input.dispatchMouseEvent",
                    "params": {"type": ev, "x": x, "y": y, "button": "left", "clickCount": 1},
                }
            )
        )
        recv_id(mid)
        mid += 1


def main() -> int:
    subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), "/lovelace/mur-carte-couverture-nuageuse"], check=False)
    time.sleep(8)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-inject-accueil-button.py")], check=False, timeout=20)
    time.sleep(1)

    page = cdp_page()
    if not page:
        print(json.dumps({"error": "no_page"}))
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(20)
    try:
        click_home(ws)
    finally:
        ws.close()

    time.sleep(6)
    final_path = ha_path()
    out = {
        "position": "coin haut-droite (fixed top:8px right:8px, 64×64px)",
        "click_xy": {"x": HOME_BTN_X, "y": HOME_BTN_Y},
        "final_path": final_path,
        "final_url": final_path,
        "ok": "/lovelace/ecranmural" in final_path,
    }
    if out["ok"]:
        grim = subprocess.run(
            ["grim", MEDIA_PROOF],
            env={**os.environ, "WAYLAND_DISPLAY": "wayland-1"},
            capture_output=True,
            text=True,
            timeout=15,
        )
        out["grim"] = grim.returncode == 0 and Path(MEDIA_PROOF).is_file()
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())