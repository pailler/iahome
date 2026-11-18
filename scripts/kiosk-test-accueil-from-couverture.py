#!/usr/bin/env python3
"""Test bouton Accueil depuis carte couverture → ecranmural."""
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

BIN = Path.home() / "bin"


def ha_url() -> str:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    for p in pages:
        if p.get("type") == "page" and "8123" in p.get("url", ""):
            return p.get("url", "")
    for p in pages:
        if p.get("type") == "page":
            return p.get("url", "")
    return ""


def main() -> int:
    subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), "/lovelace/mur-carte-couverture-nuageuse"], check=False)
    time.sleep(6)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-inject-accueil-button.py")], check=False)
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = next((p for p in pages if p.get("type") == "page"), None)
    if not page:
        print(json.dumps({"error": "no_page"}))
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=20)
    ws.send(
        json.dumps(
            {
                "id": 1,
                "method": "Runtime.evaluate",
                "params": {
                    "expression": """(() => {
          const btn = document.getElementById('kiosk-accueil-btn');
          if (!btn) return { found: false };
          btn.click();
          return { found: true };
        })()""",
                    "returnByValue": True,
                },
            }
        )
    )
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ws.close()
    time.sleep(5)
    final = ha_url()
    out = {"final_url": final, "ok": "/lovelace/ecranmural" in final}
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())