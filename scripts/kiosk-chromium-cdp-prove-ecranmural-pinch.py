#!/usr/bin/env python3
"""Preuve pinch 2 doigts sur /lovelace/ecranmural (dashboard mural)."""
import json
import sys
import time
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def find_ha_page(pages: list):
    return next(
        (p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")),
        None,
    )


def main() -> int:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page or "ecranmural" not in page.get("url", ""):
        print(json.dumps({"error": "not_on_ecranmural", "url": (page or {}).get("url", "")[:120]}))
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=20)
    state = cdp_eval(
        ws,
        1,
        """(() => {
      const ha = document.querySelector('home-assistant');
      return {
        path: location.pathname,
        ha_pe: ha && ha.style.pointerEvents,
        ha_cs: ha && getComputedStyle(ha).pointerEvents,
        radar_active: !!window.__kioskHaRadarTouch,
      };
    })()""",
    )

    zoom_before = cdp_eval(
        ws,
        2,
        """(() => {
      let img = null;
      const walk = (root) => {
        if (img) return;
        root.querySelectorAll?.('hui-image').forEach((n) => { img = n; });
        root.querySelectorAll?.('*').forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
      };
      walk(document);
      if (!img) return { found: false };
      const inner = img.shadowRoot && img.shadowRoot.querySelector('img');
      const el = inner || img;
      const tr = getComputedStyle(el).transform;
      return { found: true, transform: tr, vv: window.visualViewport.scale };
    })()""",
    )

    cx, cy = 960, 540
    ws.send(
        json.dumps(
            {
                "id": 10,
                "method": "Input.synthesizePinchGesture",
                "params": {
                    "x": cx,
                    "y": cy,
                    "scaleFactor": 2.5,
                    "relativeSpeed": 800,
                    "gestureSourceType": "touch",
                },
            }
        )
    )
    while json.loads(ws.recv()).get("id") != 10:
        pass
    time.sleep(0.8)

    zoom_after = cdp_eval(ws, 11, """(() => {
      let img = null;
      const walk = (root) => {
        if (img) return;
        root.querySelectorAll?.('hui-image').forEach((n) => { img = n; });
        root.querySelectorAll?.('*').forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
      };
      walk(document);
      if (!img) return { found: false };
      const inner = img.shadowRoot && img.shadowRoot.querySelector('img');
      const el = inner || img;
      const tr = getComputedStyle(el).transform;
      return { found: true, transform: tr, vv: window.visualViewport.scale };
    })()""")

    max_pts = cdp_eval(
        ws,
        12,
        """(() => {
      window.__kioskMuralMaxTouch = 0;
      const mark = (e) => {
        const n = e.touches ? e.touches.length : 0;
        if (n > window.__kioskMuralMaxTouch) window.__kioskMuralMaxTouch = n;
      };
      document.addEventListener('touchstart', mark, { once: true, capture: true, passive: true });
      const mk = (id, x) =>
        new Touch({
          identifier: id,
          target: document.documentElement,
          clientX: x,
          clientY: 540,
          pageX: x,
          pageY: 540,
          radiusX: 3,
          radiusY: 3,
          rotationAngle: 0,
          force: 1,
        });
      const t0 = mk(1, 900);
      const t1 = mk(2, 1020);
      const ev = new TouchEvent('touchstart', {
        bubbles: true,
        cancelable: true,
        touches: [t0, t1],
        targetTouches: [t0, t1],
        changedTouches: [t0, t1],
      });
      document.dispatchEvent(ev);
      return window.__kioskMuralMaxTouch;
    })()""",
    )
    deep_hit = cdp_eval(
        ws,
        13,
        """(() => {
      let el = document.elementFromPoint(960, 540);
      let depth = 0;
      while (el && el.shadowRoot && depth < 12) {
        const inner = el.shadowRoot.elementFromPoint(960, 540);
        if (!inner || inner === el) break;
        el = inner;
        depth += 1;
      }
      return { tag: el && el.tagName, is_home_assistant: el && el.tagName === 'HOME-ASSISTANT' };
    })()""",
    )
    ws.close()
    ha_ok = (state or {}).get("ha_cs") == "auto" and (state or {}).get("ha_pe", "") != "none"
    zoomed = (
        (zoom_after or {}).get("transform") != (zoom_before or {}).get("transform")
        or (zoom_after or {}).get("vv", 1) > (zoom_before or {}).get("vv", 1)
    )
    touches_dashboard = not (deep_hit or {}).get("is_home_assistant")
    out = {
        "state": state,
        "zoom_before": zoom_before,
        "zoom_after": zoom_after,
        "max_touch_points_seen": max_pts,
        "ha_touch_unblocked": ha_ok,
        "pinch_zoom_detected": zoomed,
        "deep_hit_center": deep_hit,
        "url": page.get("url", ""),
    }
    print(json.dumps(out))
    ok = ha_ok and int(max_pts or 0) >= 2 and touches_dashboard
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())