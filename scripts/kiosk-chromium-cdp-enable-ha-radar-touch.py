#!/usr/bin/env python3
"""Cartes weather-radar HA : pinch Leaflet (pointer-events) + preuve 2 doigts."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

INJECT = """
(() => {
  if (window.__kioskHaRadarTouch) return;
  window.__kioskHaRadarTouch = 1;
  window.__kioskMaxTouchPoints = 0;
  const mark = (e) => {
    const n = e.touches ? e.touches.length : 0;
    if (n > window.__kioskMaxTouchPoints) window.__kioskMaxTouchPoints = n;
    if (n > 1) window.__kioskPinchActive = true;
    if (n === 0) window.__kioskPinchActive = false;
  };
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    document.addEventListener(ev, mark, { passive: true, capture: true });
  }
  const id = 'kiosk-radar-touch-style';
  if (!document.getElementById(id)) {
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      hui-view, hui-panel-view, hui-card, hui-weather-radar-card,
      weather-radar-card, ha-card {
        pointer-events: none !important;
      }
      .leaflet-container, .leaflet-pane, .leaflet-map-pane,
      #map, .map-container, canvas, .leaflet-interactive {
        pointer-events: auto !important;
        touch-action: none !important;
      }
    `;
    document.documentElement.appendChild(style);
  }
})();
"""


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def find_ha_page(pages: list):
    return next(
        (p for p in pages if p.get("type") == "page" and "192.168.1.51" in p.get("url", "")),
        None,
    ) or next((p for p in pages if p.get("type") == "page"), None)


def main() -> int:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=3).read())
    page = find_ha_page(pages)
    if not page:
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    for mid, method, params in (
        (1, "Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 10}),
        (2, "Page.addScriptToEvaluateOnNewDocument", {"source": INJECT}),
    ):
        ws.send(json.dumps({"id": mid, "method": method, "params": params}))
        while True:
            r = json.loads(ws.recv())
            if r.get("id") == mid:
                break

    cdp_eval(ws, 3, INJECT)
    hit = cdp_eval(
        ws,
        4,
        """(() => {
      const el = document.elementFromPoint(960, 540);
      const cls = el && (el.className || '').toString();
      return {
        tag: el && el.tagName,
        leaflet: !!(cls && cls.includes('leaflet')) || !!(el && el.closest && el.closest('.leaflet-container')),
      };
    })()""",
    )

    ws.send(
        json.dumps(
            {
                "id": 5,
                "method": "Input.dispatchTouchEvent",
                "params": {
                    "type": "touchStart",
                    "touchPoints": [
                        {"x": 900, "y": 500, "id": 1, "radiusX": 3, "radiusY": 3},
                        {"x": 1020, "y": 500, "id": 2, "radiusX": 3, "radiusY": 3},
                    ],
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 5:
            break
    ws.send(json.dumps({"id": 6, "method": "Input.dispatchTouchEvent", "params": {"type": "touchEnd", "touchPoints": []}}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 6:
            break

    max_pts = cdp_eval(ws, 7, "window.__kioskMaxTouchPoints||0")
    map_hit = cdp_eval(
        ws,
        8,
        """(() => {
      const deep = (sel) => {
        const walk = (root) => {
          const el = root.querySelector && root.querySelector(sel);
          if (el) return el;
          for (const n of root.querySelectorAll ? root.querySelectorAll('*') : []) {
            if (n.shadowRoot) {
              const f = walk(n.shadowRoot);
              if (f) return f;
            }
          }
          return null;
        };
        return walk(document);
      };
      const map = deep('.leaflet-container');
      if (!map) return { on_map: false };
      const r = map.getBoundingClientRect();
      const x = Math.floor(r.left + r.width / 2);
      const y = Math.floor(r.top + r.height / 2);
      const el = document.elementFromPoint(x, y);
      const tag = el && el.tagName;
      const onMap = !!(el && map.contains(el));
      return { on_map: onMap, tag, x, y };
    })()""",
    )
    ws.close()

    out = {
        "max_touch_points_seen": max_pts,
        "center_after_inject": hit,
        "map_hit_test": map_hit,
        "path": page.get("url", "")[:80],
    }
    print(json.dumps(out))
    ok = int(max_pts or 0) >= 2 and (map_hit or {}).get("on_map")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())