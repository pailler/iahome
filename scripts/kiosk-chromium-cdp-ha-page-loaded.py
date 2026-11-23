#!/usr/bin/env python3
"""CDP : onglet HA chargé et peint (pas seulement document.complete + URL)."""
from __future__ import annotations

import json
import os
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

_VISUAL_EXPR = """(() => {
  const path = location.pathname;
  const docReady = document.readyState === 'complete';
  if (!docReady) {
    return {ready: false, visual: false, path, why: 'loading'};
  }
  if (path.includes('mural-youtube-embed')) {
    const fr = document.querySelector('iframe#yt, iframe#player, iframe[src*="youtube"]');
    const r = fr ? fr.getBoundingClientRect() : {width: 0, height: 0};
    const painted = r.width > 40 && r.height > 40;
    return {
      ready: true,
      visual: painted,
      path,
      href: location.href.slice(0, 120),
      w: Math.round(r.width),
      h: Math.round(r.height),
      why: painted ? 'yt_embed_ok' : fr ? 'yt_embed_small' : 'no_yt_iframe',
    };
  }
  const ha = document.querySelector('home-assistant');
  if (!ha) {
    return {ready: false, visual: false, path, why: 'no_home_assistant'};
  }
  const r = ha.getBoundingClientRect();
  const cx = Math.max(20, Math.min(innerWidth - 20, innerWidth / 2));
  const cy = Math.max(20, Math.min(innerHeight - 20, innerHeight / 2));
  const hit = document.elementFromPoint(cx, cy);
  const blankHit =
    !hit || hit === document.body || hit === document.documentElement;
  const painted = r.width > 80 && r.height > 80 && !blankHit;
  return {
    ready: docReady,
    visual: painted,
    path,
    href: location.href.slice(0, 120),
    w: Math.round(r.width),
    h: Math.round(r.height),
    why: painted ? 'ok' : blankHit ? 'blank_hit' : 'small_ha',
  };
})()"""


def find_ha_page(pages: list, path_needle: str):
    for p in pages:
        if p.get("type") != "page":
            continue
        url = p.get("url") or ""
        if "8123" not in url:
            continue
        if path_needle and path_needle not in url:
            continue
        return p
    return None


def main() -> int:
    path = sys.argv[1] if len(sys.argv) > 1 else "/lovelace/"
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 9222
    legacy = os.environ.get("KIOSK_HA_PAGE_LEGACY", "0") == "1"
    pages = json.loads(
        urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=5).read()
    )
    page = find_ha_page(pages, path)
    if not page:
        print(json.dumps({"ready": False, "visual": False, "path_needle": path}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=12)
    ws.settimeout(10)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": _VISUAL_EXPR,
                    "returnByValue": True,
                    "awaitPromise": False,
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 1:
            out = r.get("result", {}).get("result", {}).get("value") or {}
            if out is None:
                out = {"ready": False, "visual": False, "why": "eval_null"}
            break
    ws.close()
    path_ok = path in (out.get("path") or "")
    doc_ready = bool(out.get("ready")) and path_ok
    visual = bool(out.get("visual")) and path_ok
    if legacy:
        ready = doc_ready
    else:
        ready = visual
    print(json.dumps({"ready": ready, "visual": visual, "doc_ready": doc_ready, **out}))
    return 0 if ready else 4


if __name__ == "__main__":
    raise SystemExit(main())
