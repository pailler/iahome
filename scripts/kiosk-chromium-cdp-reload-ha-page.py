#!/usr/bin/env python3
"""CDP Page.reload sur l'onglet Home Assistant (ecranmural par défaut)."""
from __future__ import annotations
import json, sys, urllib.request
try:
    import websocket
except ImportError:
    sys.exit(2)

def find_ha_page(pages, path_needle):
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

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "/lovelace/ecranmural"
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 9222
    pages = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=5).read())
    page = find_ha_page(pages, path)
    if not page:
        print(json.dumps({"ok": False, "error": "no_ha_tab", "path": path}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(json.dumps({"id": 1, "method": "Page.reload", "params": {"ignoreCache": True}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.close()
    print(json.dumps({"ok": True, "reloaded": True, "url": page.get("url", "")[:120]}))
    return 0
if __name__ == "__main__":
    raise SystemExit(main())
