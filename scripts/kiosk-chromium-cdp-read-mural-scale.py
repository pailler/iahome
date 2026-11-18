#!/usr/bin/env python3
"""Lit le zoom mural (visualViewport + __kioskMuralScale)."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)


def find_ha_page(pages: list):
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


def main() -> int:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=12)
    ws.settimeout(10)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": (
                        "({vv:window.visualViewport&&window.visualViewport.scale,"
                        "tracked:window.__kioskMuralScale,path:location.pathname})"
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
    tracked = out.get("tracked")
    vv = out.get("vv")
    if isinstance(tracked, (int, float)):
        effective = tracked
    elif isinstance(vv, (int, float)):
        effective = vv
    else:
        effective = 1
    print(json.dumps({"effective": effective, **out}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())