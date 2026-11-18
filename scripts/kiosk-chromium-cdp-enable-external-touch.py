#!/usr/bin/env python3
"""nullschool / externe : pinch page (pas zoom Chromium) + preuve multitouch."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

INJECT = """
(() => {
  if (window.__kioskNullschoolTouch === 2) return;
  window.__kioskNullschoolTouch = 2;
  window.__kioskMaxTouchPoints = 0;
  const mark = (e) => {
    const n = e.touches ? e.touches.length : 0;
    if (n > window.__kioskMaxTouchPoints) window.__kioskMaxTouchPoints = n;
  };
  for (const ev of ['touchstart', 'touchmove', 'touchend']) {
    document.addEventListener(ev, mark, { passive: true, capture: true });
  }
  const style = document.createElement('style');
  style.textContent = 'html,body,#main-display,canvas,svg{touch-action:none;}';
  document.documentElement.appendChild(style);
})();
"""


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def main() -> int:
    host = sys.argv[1] if len(sys.argv) > 1 else "earth.nullschool.net"
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=3).read())
    page = next((p for p in pages if p.get("type") == "page" and host in p.get("url", "")), None)
    if not page:
        page = next((p for p in pages if p.get("type") == "page"), None)
    if not page:
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Emulation.setTouchEmulationEnabled",
                "params": {"enabled": True, "maxTouchPoints": 10},
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 1:
            break

    ws.send(
        json.dumps(
            {
                "id": 2,
                "method": "Page.addScriptToEvaluateOnNewDocument",
                "params": {"source": INJECT},
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 2:
            break

    cdp_eval(ws, 3, INJECT)
    ws.send(
        json.dumps(
            {
                "id": 4,
                "method": "Input.dispatchTouchEvent",
                "params": {
                    "type": "touchStart",
                    "touchPoints": [
                        {"x": 920, "y": 540, "id": 1, "radiusX": 2, "radiusY": 2},
                        {"x": 1000, "y": 540, "id": 2, "radiusX": 2, "radiusY": 2},
                    ],
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 4:
            break
    ws.send(
        json.dumps(
            {
                "id": 5,
                "method": "Input.dispatchTouchEvent",
                "params": {"type": "touchEnd", "touchPoints": []},
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 5:
            break

    max_pts = cdp_eval(ws, 6, "window.__kioskMaxTouchPoints||0")
    tag = cdp_eval(
        ws,
        7,
        "(()=>{const el=document.elementFromPoint(960,540);return el&&el.tagName;})()",
    )
    ws.close()
    out = {"max_touch_points_seen": max_pts, "center_tag": tag, "host": host}
    print(json.dumps(out))
    return 0 if int(max_pts or 0) >= 2 else 1


if __name__ == "__main__":
    raise SystemExit(main())