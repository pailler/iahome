#!/usr/bin/env python3
"""CDP : onglet HA réellement chargé (URL 8123 + chemin Lovelace), pas seulement argv Chromium."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)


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
    pages = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=5).read())
    page = find_ha_page(pages, path)
    if not page:
        print(json.dumps({"ready": False, "path_needle": path}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=12)
    ws.settimeout(8)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": (
                        "({ready:document.readyState==='complete',"
                        "path:location.pathname,href:location.href.slice(0,120)})"
                    ),
                    "returnByValue": True,
                    "timeout": 4000,
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 1:
            out = r.get("result", {}).get("result", {}).get("value") or {}
            break
    ws.close()
    ready = bool(out.get("ready")) and path in (out.get("path") or "")
    print(json.dumps({"ready": ready, **out}))
    return 0 if ready else 4


if __name__ == "__main__":
    raise SystemExit(main())