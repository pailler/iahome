#!/usr/bin/env python3
"""CDP : évite la suspension média YouTube (visibility / onglet arrière-plan)."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request

CDP = "http://127.0.0.1:9222/json"

KEEPALIVE_JS = r"""
(() => {
  const tick = () => {
    try {
      const v = document.querySelector("video");
      if (v && v.paused && !v.ended) v.play().catch(() => {});
      const fr = document.querySelector("iframe#yt, iframe[src*='youtube']");
      if (fr) fr.focus();
    } catch (e) {}
  };
  tick();
  setInterval(tick, 45000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick();
  });
  if ("wakeLock" in navigator) {
  navigator.wakeLock.request("screen").catch(() => {});
  }
})();
"""


def main() -> int:
    try:
        with urllib.request.urlopen(CDP, timeout=3) as resp:
            tabs = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError):
        return 0

    target = None
    for tab in tabs:
        if not isinstance(tab, dict):
            continue
        url = (tab.get("url") or "").lower()
        if "youtube" in url or "mural-youtube-embed" in url or ":8765/youtube" in url:
            target = tab
            break
    if not target:
        for tab in tabs:
            if tab.get("type") == "page":
                target = tab
                break
    if not target or not target.get("webSocketDebuggerUrl"):
        return 0

    try:
        import websocket  # type: ignore
    except ImportError:
        return 0

    ws_url = target["webSocketDebuggerUrl"]
    try:
        ws = websocket.create_connection(ws_url, timeout=8)
        ws.send(json.dumps({"id": 1, "method": "Runtime.evaluate", "params": {"expression": KEEPALIVE_JS}}))
        ws.recv()
        ws.close()
    except Exception:
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())