#!/usr/bin/env python3
"""Pinch ecranmural → CSS transform + /mural-scale (setPageScaleFactor)."""
import json
import os
import sys
import urllib.request
from pathlib import Path

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

BIN = Path.home() / "bin"
SNIPPET = Path(__file__).resolve().parent / "kiosk-mural-pinch-inject.js"
if not SNIPPET.is_file():
    SNIPPET = BIN / "kiosk-mural-pinch-inject.js"
INJECT = SNIPPET.read_text(encoding="utf-8") if SNIPPET.is_file() else ""


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def find_ha_page(pages: list):
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


def main() -> int:
    if not INJECT.strip():
        print(json.dumps({"error": "missing_kiosk-mural-pinch-inject.js"}))
        return 2
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_ha_page(pages)
    if not page:
        print(json.dumps({"error": "no_ha_page"}))
        return 3
    if "ecranmural" not in page.get("url", ""):
        print(json.dumps({"skipped": True, "url": page.get("url", "")[:100]}))
        return 0

    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=20)
    ws.settimeout(25)
    ws.send(json.dumps({"id": 1, "method": "Page.addScriptToEvaluateOnNewDocument", "params": {"source": INJECT}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    cdp_eval(ws, 2, "delete window.__kioskMuralPinchVer;")
    cdp_eval(ws, 3, INJECT)
    ws.close()

    print(json.dumps({"injected": True, "pinch_ver": 4, "url": page.get("url", "")[:100]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())