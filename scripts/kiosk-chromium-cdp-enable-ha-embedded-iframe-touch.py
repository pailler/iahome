#!/usr/bin/env python3
"""Cartes mur HA en iframe (Windy, Blitzortung, Météo France…) : tactile iframe."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

HOST_SNIP = (sys.argv[1] if len(sys.argv) > 1 else "").strip().lower()

INJECT = r"""
((hostSnip) => {
  const VER = 1;
  if (window.__kioskEmbedIframeVer === VER && window.__kioskEmbedHost === hostSnip) return;
  if (typeof window.__kioskEmbedIframeStop === 'function') window.__kioskEmbedIframeStop();
  window.__kioskEmbedHost = hostSnip;
  window.__kioskEmbedIframeVer = VER;
  window.__kioskMaxTouchPoints = 0;
  const mark = (e) => {
    const n = e.touches ? e.touches.length : 0;
    if (n > window.__kioskMaxTouchPoints) window.__kioskMaxTouchPoints = n;
  };
  const onStart = (e) => mark(e);
  const pierce = () => {
    const ha = document.querySelector('home-assistant');
    if (ha) ha.style.setProperty('pointer-events', 'none', 'important');
    const walk = (root) => {
      root.querySelectorAll?.('iframe').forEach((f) => {
        const src = (f.src || f.getAttribute('src') || '').toLowerCase();
        if (!hostSnip || src.includes(hostSnip)) {
          f.style.setProperty('pointer-events', 'auto', 'important');
          f.style.setProperty('touch-action', 'none', 'important');
        }
      });
      root.querySelectorAll?.('*').forEach((n) => {
        if (n.shadowRoot) walk(n.shadowRoot);
      });
    };
    walk(document);
  };
  pierce();
  document.addEventListener('touchstart', onStart, { passive: true, capture: true });
  let pierceScheduled = 0;
  const obs = () => {
    const now = Date.now();
    if (now - pierceScheduled < 300) return;
    pierceScheduled = now;
    pierce();
  };
  const mo = new MutationObserver(obs);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  window.__kioskEmbedIframeStop = () => {
    mo.disconnect();
    document.removeEventListener('touchstart', onStart, true);
    const ha = document.querySelector('home-assistant');
    if (ha) ha.style.removeProperty('pointer-events');
    document.querySelectorAll('iframe').forEach((f) => {
      f.style.removeProperty('pointer-events');
      f.style.removeProperty('touch-action');
    });
  };
})(%HOST%);
"""


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == mid:
            return r.get("result", {}).get("result", {}).get("value")


def find_ha_page(pages: list):
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


def main() -> int:
    host_js = json.dumps(HOST_SNIP)
    source = INJECT.replace("%HOST%", host_js)
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(json.dumps({"id": 1, "method": "Page.addScriptToEvaluateOnNewDocument", "params": {"source": source}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.send(json.dumps({"id": 2, "method": "Emulation.setTouchEmulationEnabled", "params": {"enabled": True, "maxTouchPoints": 10}}))
    while json.loads(ws.recv()).get("id") != 2:
        pass
    cdp_eval(ws, 3, source)
    probe = cdp_eval(
        ws,
        4,
        f"""(() => {{
      let iframe = null;
      const walk = (root) => {{
        root.querySelectorAll?.('iframe').forEach((f) => {{
          const src = (f.src || '').toLowerCase();
          if (!{host_js} || src.includes({host_js})) iframe = f;
        }});
        root.querySelectorAll?.('*').forEach((n) => {{ if (n.shadowRoot) walk(n.shadowRoot); }});
      }};
      walk(document);
      if (!iframe) return {{ found: false }};
      const r = iframe.getBoundingClientRect();
      return {{
        found: true,
        src: (iframe.src || '').slice(0, 80),
        w: r.width,
        h: r.height,
        embed: !!window.__kioskEmbedIframeVer,
      }};
    }})()""",
    )
    mx = int((probe or {}).get("w") or 1920) // 2
    my = int((probe or {}).get("h") or 1080) // 2
    ws.send(
        json.dumps(
            {
                "id": 5,
                "method": "Input.dispatchTouchEvent",
                "params": {
                    "type": "touchStart",
                    "touchPoints": [
                        {"x": mx - 50, "y": my, "id": 1},
                        {"x": mx + 50, "y": my, "id": 2},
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
    ws.close()
    out = {"host": HOST_SNIP, "probe": probe, "max_touch_points_seen": max_pts, "path": page.get("url", "")[:90]}
    print(json.dumps(out))
    ok = (probe or {}).get("found") and int(max_pts or 0) >= 2
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())