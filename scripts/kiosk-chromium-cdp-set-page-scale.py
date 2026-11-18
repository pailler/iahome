#!/usr/bin/env python3
"""CDP : Emulation.setPageScaleFactor (contourne --disable-pinch sur ecranmural)."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)


def find_ha_page(pages: list):
    return next(
        (p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")),
        None,
    )


def main() -> int:
    scale = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
    scale = max(0.5, min(4.0, scale))
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(json.dumps({"id": 1, "method": "Emulation.setPageScaleFactor", "params": {"pageScaleFactor": scale}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.send(
        json.dumps(
            {
                "id": 2,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": (
                        f"(() => {{ const s={scale}; window.__kioskMuralScale=s; const html=document.documentElement;"
                        "if(Math.abs(s-1)<0.02){{html.style.removeProperty('transform');html.style.removeProperty('width');html.style.removeProperty('height');}}"
                        f"else{{html.style.transform='scale('+s+')';html.style.transformOrigin='top left';"
                        f"html.style.width=(100/s)+'%';html.style.height=(100/s)+'%';}}"
                        "return {{vv:window.visualViewport&&window.visualViewport.scale,tracked:window.__kioskMuralScale,"
                        "htmlTransform:getComputedStyle(html).transform,path:location.pathname}}; }})()"
                    ),
                    "returnByValue": True,
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 2:
            out = r.get("result", {}).get("result", {}).get("value") or {}
            break
    ws.close()
    print(json.dumps({"requested": scale, **out}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())