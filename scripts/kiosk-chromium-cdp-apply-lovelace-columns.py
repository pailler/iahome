#!/usr/bin/env python3
"""CDP : 4 colonnes Lovelace sur 1024px (sections --column-min-width)."""
import json
import sys
from pathlib import Path

import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

BIN = Path(__file__).resolve().parent
SNIPPET = BIN / "kiosk-lovelace-mur-columns-inject.js"


def find_ha_page(pages: list):
    return next(
        (p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")),
        None,
    )


def main() -> int:
    if not SNIPPET.is_file():
        print(json.dumps({"error": "missing_snippet"}))
        return 2
    src = SNIPPET.read_text(encoding="utf-8")
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {"expression": "delete window.__kioskLovelaceColsVer;"},
            }
        )
    )
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.send(
        json.dumps(
            {
                "id": 2,
                "method": "Runtime.evaluate",
                "params": {"expression": src, "returnByValue": True, "timeout": 5000},
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 2:
            applied = bool(r.get("result", {}).get("result", {}).get("value"))
            break
    ws.send(
        json.dumps(
            {
                "id": 3,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": """(() => {
                      const items=[];
                      function walk(root){for(const el of root.querySelectorAll('*')){
                        if(el.tagName&&el.tagName.toLowerCase()==='hui-grid-section'){
                          const r=el.getBoundingClientRect();
                          items.push({w:Math.round(r.width),x:Math.round(r.x),y:Math.round(r.y)});
                        }
                        if(el.shadowRoot)walk(el.shadowRoot);
                      }}
                      walk(document);
                      const rows={}; for(const it of items)rows[it.y]=(rows[it.y]||0)+1;
                      return {path:location.pathname,vv:visualViewport&&visualViewport.scale,
                        vvW:visualViewport&&visualViewport.width,rowCols:rows,items,count:items.length};
                    })()""",
                    "returnByValue": True,
                },
            }
        )
    )
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == 3:
            out = r.get("result", {}).get("result", {}).get("value") or {}
            break
    ws.close()
    print(json.dumps({"columns_inject": True, "eval_return": applied, **out}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())