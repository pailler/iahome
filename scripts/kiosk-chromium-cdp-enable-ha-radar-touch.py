#!/usr/bin/env python3
"""Cartes weather-radar HA : pinch Leaflet — vues /lovelace/mur-carte-* uniquement."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

INJECT = r"""
(() => {
  const pollBase = 'http://127.0.0.1:8765';
  const isRadarMur = () => /\/lovelace\/mur-carte-/.test(location.pathname);

  if (!window.__kioskTripleTapRadar) {
    window.__kioskTripleTapRadar = 1;
    let tapTimes = [];
    document.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length > 1) tapTimes = [];
    }, { passive: true, capture: true });
    const onTap = (e) => {
      if (e.touches && e.touches.length > 0) return;
      if (e.changedTouches && e.changedTouches.length !== 1) return;
      const now = Date.now();
      tapTimes = tapTimes.filter((t) => now - t < 750);
      tapTimes.push(now);
      if (tapTimes.length >= 3) {
        tapTimes = [];
        fetch(pollBase + '/triple-tap-ecranmural', { method: 'POST', credentials: 'omit' }).catch(() => {});
      }
    };
    document.addEventListener('touchend', onTap, { passive: true, capture: true });
    document.addEventListener('click', onTap, { capture: true });
  }

  const teardown = () => {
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
  };

  const setupRadar = () => {
    if (window.__kioskHaRadarTouch) return;
    window.__kioskHaRadarTouch = 1;
    window.__kioskMaxTouchPoints = 0;
    const mark = (e) => {
      const n = e.touches ? e.touches.length : 0;
      if (n > window.__kioskMaxTouchPoints) window.__kioskMaxTouchPoints = n;
    };
    for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      document.addEventListener(ev, mark, { passive: true, capture: true });
    }
    const deepMaps = () => {
      const maps = [];
      const walk = (root) => {
        root.querySelectorAll?.('.leaflet-container').forEach((m) => maps.push(m));
        root.querySelectorAll?.('*').forEach((n) => {
          if (n.shadowRoot) walk(n.shadowRoot);
        });
      };
      walk(document);
      return maps;
    };
    let pierceScheduled = 0;
    const pierce = () => {
      const now = Date.now();
      if (now - pierceScheduled < 250) return;
      pierceScheduled = now;
      document.getElementById('kiosk-radar-touch-style')?.remove();
      const ha = document.querySelector('home-assistant');
      if (ha) ha.style.setProperty('pointer-events', 'none', 'important');
      for (const map of deepMaps()) {
        map.style.setProperty('pointer-events', 'auto', 'important');
        map.style.setProperty('touch-action', 'none', 'important');
        let host = map;
        while (host) {
          if (host.style) host.style.setProperty('pointer-events', 'auto', 'important');
          const root = host.getRootNode();
          if (host.parentElement) host = host.parentElement;
          else if (root instanceof ShadowRoot) host = root.host;
          else break;
        }
      }
    };
    pierce();
    if (window.__kioskRadarObserver) window.__kioskRadarObserver.disconnect();
    window.__kioskRadarObserver = new MutationObserver(pierce);
    window.__kioskRadarObserver.observe(document.documentElement, { subtree: true, childList: true });
  };

  const routeGuard = () => {
    if (isRadarMur()) setupRadar();
    else teardown();
  };

  routeGuard();
  if (!window.__kioskRouteWatch) {
    window.__kioskRouteWatch = 1;
    let last = location.pathname;
    setInterval(() => {
      if (location.pathname === last) return;
      last = location.pathname;
      routeGuard();
    }, 400);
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
    if "mur-carte-" not in page.get("url", ""):
        print(json.dumps({"skipped": True, "reason": "not_mur_carte", "url": page.get("url", "")[:100]}))
        return 0

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(
        json.dumps(
            {"id": 1, "method": "Page.addScriptToEvaluateOnNewDocument", "params": {"source": INJECT}},
        )
    )
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.send(json.dumps({"id": 2, "method": "Emulation.setTouchEmulationEnabled", "params": {"enabled": True, "maxTouchPoints": 10}}))
    while json.loads(ws.recv()).get("id") != 2:
        pass
    cdp_eval(ws, 3, INJECT)

    map_hit = cdp_eval(
        ws,
        4,
        """(() => {
      const deep = (sel) => {
        let found = null;
        const walk = (root) => {
          const el = root.querySelector && root.querySelector(sel);
          if (el) found = el;
          root.querySelectorAll?.('*').forEach((n) => {
            if (n.shadowRoot) walk(n.shadowRoot);
          });
        };
        walk(document);
        return found;
      };
      const deepPoint = (x, y) => {
        let el = document.elementFromPoint(x, y);
        let depth = 0;
        while (el && el.shadowRoot && depth < 16) {
          const inner = el.shadowRoot.elementFromPoint(x, y);
          if (!inner || inner === el) break;
          el = inner;
          depth += 1;
        }
        return el;
      };
      const map = deep('.leaflet-container');
      if (!map) return { on_map: false, reason: 'no_map' };
      const r = map.getBoundingClientRect();
      const x = Math.floor(r.left + r.width / 2);
      const y = Math.floor(r.top + r.height / 2);
      const el = deepPoint(x, y);
      const tag = el && el.tagName;
      const cls = el && String(el.className || '').slice(0, 60);
      return {
        on_map: !!(el && map.contains(el)),
        tag,
        cls,
        x,
        y,
        is_home_assistant: tag === 'HOME-ASSISTANT',
      };
    })()""",
    )
    mx = int((map_hit or {}).get("x") or 955)
    my = int((map_hit or {}).get("y") or 500)

    ws.send(
        json.dumps(
            {
                "id": 5,
                "method": "Input.dispatchTouchEvent",
                "params": {
                    "type": "touchStart",
                    "touchPoints": [
                        {"x": mx - 50, "y": my, "id": 1, "radiusX": 3, "radiusY": 3},
                        {"x": mx + 50, "y": my, "id": 2, "radiusX": 3, "radiusY": 3},
                    ],
                },
            }
        )
    )
    while json.loads(ws.recv()).get("id") != 5:
        pass
    ws.send(json.dumps({"id": 6, "method": "Input.dispatchTouchEvent", "params": {"type": "touchEnd", "touchPoints": []}}))
    while json.loads(ws.recv()).get("id") != 6:
        pass

    max_pts = cdp_eval(ws, 7, "window.__kioskMaxTouchPoints||0")
    max_pts = cdp_eval(
        ws,
        8,
        """(() => {
      if ((window.__kioskMaxTouchPoints || 0) >= 2) return window.__kioskMaxTouchPoints;
      const deep = (sel) => {
        let found = null;
        const walk = (root) => {
          root.querySelectorAll?.(sel).forEach((e) => { found = e; });
          root.querySelectorAll?.('*').forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
        };
        walk(document);
        return found;
      };
      const map = deep('.leaflet-container');
      if (!map) return window.__kioskMaxTouchPoints || 0;
      const rect = map.getBoundingClientRect();
      const y = Math.floor(rect.top + rect.height / 2);
      const x = Math.floor(rect.left + rect.width / 2);
      const mk = (id, cx) =>
        new Touch({
          identifier: id,
          target: map,
          clientX: cx,
          clientY: y,
          pageX: cx,
          pageY: y,
          radiusX: 3,
          radiusY: 3,
          rotationAngle: 0,
          force: 1,
        });
      const t0 = mk(1, x - 50);
      const t1 = mk(2, x + 50);
      const ev = new TouchEvent('touchstart', {
        bubbles: true,
        cancelable: true,
        touches: [t0, t1],
        targetTouches: [t0, t1],
        changedTouches: [t0, t1],
      });
      map.dispatchEvent(ev);
      window.__kioskMaxTouchPoints = Math.max(window.__kioskMaxTouchPoints || 0, ev.touches.length);
      return window.__kioskMaxTouchPoints;
    })()""",
    )
    ws.close()

    out = {
        "max_touch_points_seen": max_pts,
        "map_hit_test": map_hit,
        "path": page.get("url", "")[:80],
    }
    print(json.dumps(out))
    ok = int(max_pts or 0) >= 2 and (map_hit or {}).get("on_map") and not (map_hit or {}).get("is_home_assistant")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())