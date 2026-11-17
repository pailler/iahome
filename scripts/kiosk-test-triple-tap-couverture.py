#!/usr/bin/env python3
"""Test triple-tap depuis mur-carte-couverture-nuageuse → ecranmural (CDP, 1 Chromium)."""
from __future__ import annotations

import json
import subprocess
import sys
import time
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

HA_BASE = "http://192.168.1.51:8123"
COUVERTURE = f"{HA_BASE}/lovelace/mur-carte-couverture-nuageuse?kiosk"
HOME = __import__("pathlib").Path.home()
BIN = HOME / "bin"


def ha_page_url() -> str | None:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    for p in pages:
        if p.get("type") == "page" and "8123" in p.get("url", ""):
            return p.get("url")
    return None


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def main() -> int:
    subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), "/lovelace/mur-carte-couverture-nuageuse"], check=False)
    time.sleep(5)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ha-radar-touch.py")], check=False)
    time.sleep(1)

    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=20)
    trip = cdp_eval(
        ws,
        1,
        """(() => {
      const deep = (sel) => {
        let found = document;
        const walk = (root) => {
          root.querySelectorAll?.(sel).forEach((e) => { found = e; });
          root.querySelectorAll?.('*').forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
        };
        walk(document);
        return found;
      };
      const map = deep('.leaflet-container');
      const target = map || document.documentElement;
      const r = map ? map.getBoundingClientRect() : { left: 400, top: 400, width: 200, height: 200 };
      const x = Math.floor(r.left + r.width / 2);
      const y = Math.floor(r.top + Math.min(r.height * 0.25, 240));
      const mkTouch = () =>
        new Touch({
          identifier: 1,
          target,
          clientX: x,
          clientY: y,
          pageX: x,
          pageY: y,
          radiusX: 2,
          radiusY: 2,
          rotationAngle: 0,
          force: 1,
        });
      for (let i = 0; i < 3; i += 1) {
        const t = mkTouch();
        const ev = new TouchEvent('touchend', {
          bubbles: true,
          cancelable: true,
          touches: [],
          targetTouches: [],
          changedTouches: [t],
        });
        document.dispatchEvent(ev);
      }
      return { x, y, on_map: !!(map && map.contains(target)) };
    })()""",
    )
    ws.close()
    time.sleep(5)
    final = ha_page_url() or ""
    out = {"triple_sim": trip, "final_url": final, "ok": "/lovelace/ecranmural" in final}
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())