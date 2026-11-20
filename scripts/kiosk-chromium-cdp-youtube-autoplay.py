#!/usr/bin/env python3
"""CDP : démarrer la lecture YouTube sans toucher le panneau (clic synthétique + play)."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

CDP_LIST = "http://127.0.0.1:9222/json"
LOG = os.path.expanduser("~/kiosk.log")

UNMUTE_JS = r"""
(() => {
  const v = document.querySelector("video");
  if (v) {
    v.muted = false;
    if (v.volume < 0.5) v.volume = 1;
    v.play().catch(() => {});
    return v.paused ? "unmute-paused" : "unmute-ok";
  }
  return "no-video";
})()
"""

PLAY_JS = r"""
(() => {
  const pick = () => {
    const btn = document.querySelector(
      ".ytp-large-play-button, .ytp-cued-thumbnail-overlay, .ytp-play-button, " +
        'button[aria-label*="Play"], button[aria-label*="Lire"]'
    );
    if (btn) {
      btn.click();
      return "button";
    }
    const v = document.querySelector("video");
    if (v) {
      if (v.paused && !v.ended) v.play().catch(() => {});
      return v.paused ? "video-paused" : "video-playing";
    }
    const fr = document.querySelector('iframe#player, iframe#yt, iframe[src*="youtube"]');
    if (fr) {
      fr.focus();
      try { fr.contentWindow && fr.contentWindow.focus(); } catch (e) {}
      fr.click();
      return "iframe";
    }
    return "none";
  };
  const a = pick();
  const v = document.querySelector("video");
  if (v && !v.paused && v.readyState >= 2) return "playing";
  return a;
})()
"""

STATE_JS = r"""
(() => {
  const v = document.querySelector("video");
  if (!v) return "no-video";
  if (!v.paused && v.readyState >= 2 && v.currentTime >= 0) return "playing";
  if (!v.paused) return "started";
  return "paused";
})()
"""


def log_line(msg: str) -> None:
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(f"youtube-autoplay: {msg}\n")
    except OSError:
        pass


def fetch_tabs() -> list:
    try:
        raw = urllib.request.urlopen(CDP_LIST, timeout=3).read()
        return json.loads(raw.decode())
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError, OSError):
        return []


def with_cdp(ws_url: str, fn) -> str:
    try:
        import websocket  # type: ignore
    except ImportError:
        return ""
    ws = websocket.create_connection(ws_url, timeout=10)
    msg_id = 0

    def call(method: str, params: dict | None = None) -> dict:
        nonlocal msg_id
        msg_id += 1
        ws.send(json.dumps({"id": msg_id, "method": method, "params": params or {}}))
        while True:
            resp = json.loads(ws.recv())
            if resp.get("id") != msg_id:
                continue
            if "error" in resp:
                return {}
            return resp.get("result") or {}

    try:
        call("Runtime.enable", None)
        call("Page.enable", None)
        return fn(call)
    finally:
        ws.close()


def evaluate(ws_url: str, expression: str) -> str:
    def run(call):
        r = call(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True},
        )
        val = (r.get("result") or {}).get("value")
        return "" if val is None else str(val)

    return with_cdp(ws_url, run)


def click_center(ws_url: str) -> None:
    def run(call):
        metrics = call("Page.getLayoutMetrics", None)
        vw = metrics.get("visualViewport") or metrics.get("layoutViewport") or {}
        w = int(vw.get("clientWidth") or 1920)
        h = int(vw.get("clientHeight") or 1080)
        x, y = w // 2, h // 2
        for typ in ("mousePressed", "mouseReleased"):
            call(
                "Input.dispatchMouseEvent",
                {
                    "type": typ,
                    "x": x,
                    "y": y,
                    "button": "left",
                    "clickCount": 1,
                },
            )
        return ""

    with_cdp(ws_url, run)


def unmute_hdmi() -> None:
    script = os.path.expanduser("~/bin/kiosk-audio-ensure-playback.py")
    if os.path.isfile(script):
        subprocess.run(
            ["python3", script, "all", "85"],
            check=False,
            timeout=90,
        )
        return
    if not shutil.which("pactl"):
        return
    subprocess.run(
        ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "0"],
        check=False,
        timeout=4,
    )


def main() -> int:
    playing = False
    last_states: list[str] = []
    page_url = ""

    for attempt in range(8):
        if attempt:
            time.sleep(1.25)
        for tab in fetch_tabs():
            if tab.get("type") == "page" and "mural-youtube-embed" in (tab.get("url") or ""):
                page_url = tab.get("url") or ""
        for tab in fetch_tabs():
            ttype = tab.get("type")
            if ttype not in ("page", "iframe"):
                continue
            url = tab.get("url") or ""
            if "youtube" not in url and "mural-youtube-embed" not in url:
                continue
            ws = tab.get("webSocketDebuggerUrl")
            if not ws:
                continue
            action = evaluate(ws, PLAY_JS)
            state = evaluate(ws, STATE_JS)
            last_states.append(f"{url[:64]}:{state}:{action}")
            if state == "playing" or action == "playing" or action == "video-playing":
                playing = True
                evaluate(ws, UNMUTE_JS)
                unmute_hdmi()
                log_line(f"OK attempt={attempt} {last_states[-1]}")
                return 0
            if ttype == "page" and "mural-youtube-embed" in url:
                click_center(ws)
                if shutil.which("xdotool"):
                    env = os.environ.copy()
                    env.setdefault("DISPLAY", ":0")
                    subprocess.run(
                        ["xdotool", "key", "--clearmodifiers", "space"],
                        env=env,
                        check=False,
                        timeout=4,
                    )

    log_line(f"incomplete states={last_states}")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())