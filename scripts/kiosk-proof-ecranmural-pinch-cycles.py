#!/usr/bin/env python3
"""Preuve : 3+ cycles pinch in/out sur ecranmural (scale monte et redescend)."""
import json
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
CYCLES = 3


def ha_page():
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=8).read())
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


def read_scale() -> float:
    raw = subprocess.check_output([sys.executable, str(BIN / "kiosk-chromium-cdp-read-mural-scale.py")], text=True)
    data = json.loads(raw)
    return float(data.get("effective") or data.get("vv") or 1)


def synth_pinch(page: dict, spread_start: int, spread_end: int) -> None:
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(20)
    expr = f"""(() => {{
      const mk = (id, x, y) => new Touch({{
        identifier: id, target: document.documentElement, clientX: x, clientY: y,
        pageX: x, pageY: y, radiusX: 8, radiusY: 8, rotationAngle: 0, force: 1,
      }});
      const y = 540;
      const h0 = {spread_start // 2};
      const h1 = {spread_end // 2};
      const t0 = mk(1, 960 - h0, y);
      const t1 = mk(2, 960 + h0, y);
      document.dispatchEvent(new TouchEvent('touchstart', {{
        bubbles: true, cancelable: true, touches: [t0, t1], targetTouches: [t0, t1], changedTouches: [t0, t1],
      }}));
      const t0b = mk(1, 960 - h1, y);
      const t1b = mk(2, 960 + h1, y);
      document.dispatchEvent(new TouchEvent('touchmove', {{
        bubbles: true, cancelable: true, touches: [t0b, t1b], targetTouches: [t0b, t1b], changedTouches: [t0b, t1b],
      }}));
      document.dispatchEvent(new TouchEvent('touchend', {{
        bubbles: true, cancelable: true, touches: [], changedTouches: [t0b, t1b],
      }}));
      return {{ from: h0 * 2, to: h1 * 2 }};
    }})()"""
    ws.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.close()


def main() -> int:
    subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), "/lovelace/ecranmural"], check=False)
    time.sleep(6)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ecranmural-pinch.py")], check=False)
    time.sleep(0.5)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-set-page-scale.py"), "1"], check=False)
    time.sleep(0.6)

    samples = []
    ok_cycles = 0
    page = ha_page()
    if not page:
        print(json.dumps({"error": "no_page"}))
        return 3

    for i in range(CYCLES):
        s0 = read_scale()
        synth_pinch(page, 100, 280)
        time.sleep(0.75)
        s_out = read_scale()
        synth_pinch(page, 280, 105)
        time.sleep(0.75)
        s_in = read_scale()
        went_out = s_out < s0 - 0.04
        went_in = s_in > s_out + 0.04
        cycle_ok = went_out and went_in
        if cycle_ok:
            ok_cycles += 1
        samples.append(
            {
                "cycle": i + 1,
                "start": round(s0, 3),
                "after_pinch_out": round(s_out, 3),
                "after_pinch_in": round(s_in, 3),
                "went_out": went_out,
                "went_in": went_in,
                "ok": cycle_ok,
            }
        )

    out = {
        "cycles": CYCLES,
        "ok_cycles": ok_cycles,
        "samples": samples,
        "ok": ok_cycles >= CYCLES,
        "path": "/lovelace/ecranmural",
    }
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())