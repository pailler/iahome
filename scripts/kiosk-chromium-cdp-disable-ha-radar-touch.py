#!/usr/bin/env python3
"""Retire le routage tactile radar (dashboard ecranmural pinch)."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

TEARDOWN = """
(() => {
  if (window.__kioskRadarObserver) {
    window.__kioskRadarObserver.disconnect();
    window.__kioskRadarObserver = null;
  }
  document.getElementById('kiosk-radar-touch-style')?.remove();
  const ha = document.querySelector('home-assistant');
  if (ha) ha.style.removeProperty('pointer-events');
  const walk = (root) => {
    root.querySelectorAll?.('.leaflet-container').forEach((m) => {
      m.style.removeProperty('pointer-events');
      m.style.removeProperty('touch-action');
    });
    root.querySelectorAll?.('*').forEach((n) => {
      if (n.shadowRoot) walk(n.shadowRoot);
    });
  };
  walk(document);
  window.__kioskHaRadarTouch = 0;
  return {
    path: location.pathname,
    ha_pe: ha && ha.style.pointerEvents,
    ha_cs: ha && getComputedStyle(ha).pointerEvents,
  };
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
    out = cdp_eval(ws, 1, TEARDOWN)
    ws.close()
    print(json.dumps(out or {}))
    ok = (out or {}).get("ha_cs") == "auto" and (out or {}).get("ha_pe", "") != "none"
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())