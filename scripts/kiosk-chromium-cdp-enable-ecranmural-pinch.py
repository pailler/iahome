#!/usr/bin/env python3
"""Pinch ecranmural → Emulation.setPageScaleFactor (visualViewport.scale)."""
import json
import os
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

INJECT = r"""
(() => {
  if (!/\/lovelace\/ecranmural/.test(location.pathname)) return;
  const pollBase = 'http://127.0.0.1:8765';
  const PINCH_VER = 2;
  const trackedScale = () => {
    const t = window.__kioskMuralScale;
    if (typeof t === 'number' && t > 0) return t;
    const vv = window.visualViewport && window.visualViewport.scale;
    return typeof vv === 'number' && vv > 0 ? vv : 1;
  };
  const syncFromViewport = () => {
    const vv = window.visualViewport && window.visualViewport.scale;
    if (typeof vv === 'number' && vv > 0) window.__kioskMuralScale = vv;
    else if (typeof window.__kioskMuralScale !== 'number') window.__kioskMuralScale = 1;
  };
  const dist = (t) => {
    const a = t[0];
    const b = t[1];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  const postScale = (next, force) => {
    const clamped = Math.min(4, Math.max(0.5, next));
    window.__kioskMuralScale = clamped;
    const now = Date.now();
    if (!force && now - (window.__kioskMuralLastPost || 0) < 35) return clamped;
    window.__kioskMuralLastPost = now;
    fetch(
      pollBase + '/mural-scale?scale=' + encodeURIComponent(String(clamped)),
      { method: 'POST', credentials: 'omit', mode: 'cors' },
    ).catch(() => {});
    return clamped;
  };
  const boot = () => {
    syncFromViewport();
    let baseDist = 0;
    let baseScale = trackedScale();
    let pinchActive = false;
    const onStart = (e) => {
      if (e.touches.length >= 2) {
        baseDist = dist(e.touches);
        baseScale = trackedScale();
        pinchActive = true;
      } else if (e.touches.length < 2) {
        baseDist = 0;
        pinchActive = false;
      }
    };
    const onMove = (e) => {
      if (!pinchActive || e.touches.length !== 2 || baseDist <= 0) return;
      e.preventDefault();
      const ratio = dist(e.touches) / baseDist;
      if (!Number.isFinite(ratio) || ratio <= 0) return;
      postScale(baseScale / ratio, false);
    };
    const onEnd = (e) => {
      if (e.touches.length < 2) {
        if (pinchActive) postScale(trackedScale(), true);
        baseDist = 0;
        pinchActive = false;
      }
    };
    document.addEventListener('touchstart', onStart, { passive: true, capture: true });
    document.addEventListener('touchmove', onMove, { passive: false, capture: true });
    document.addEventListener('touchend', onEnd, { passive: true, capture: true });
    document.addEventListener('touchcancel', onEnd, { passive: true, capture: true });
    window.__kioskMuralPinchStop = () => {
      document.removeEventListener('touchstart', onStart, true);
      document.removeEventListener('touchmove', onMove, true);
      document.removeEventListener('touchend', onEnd, true);
      document.removeEventListener('touchcancel', onEnd, true);
    };
  };
  if (window.__kioskMuralPinchVer === PINCH_VER) return;
  if (typeof window.__kioskMuralPinchStop === 'function') window.__kioskMuralPinchStop();
  window.__kioskMuralPinchVer = PINCH_VER;
  boot();
  if (!window.__kioskMuralRouteWatch) {
    window.__kioskMuralRouteWatch = 1;
    let last = location.pathname;
    setInterval(() => {
      if (location.pathname === last) return;
      last = location.pathname;
      if (!/\/lovelace\/ecranmural/.test(last)) {
        window.__kioskMuralScale = 1;
        fetch(pollBase + '/mural-scale?scale=1', { method: 'POST', credentials: 'omit', mode: 'cors' }).catch(() => {});
      }
    }, 400);
  }
})();
"""


def cdp_eval(ws, mid: int, expr: str, *, await_promise: bool = False):
    ws.send(
        json.dumps(
            {
                "id": mid,
                "method": "Runtime.evaluate",
                "params": {"expression": expr, "returnByValue": True, "awaitPromise": await_promise},
            }
        )
    )
    while True:
        resp = json.loads(ws.recv())
        if resp.get("id") == mid:
            return resp.get("result", {}).get("result", {}).get("value")


def find_ha_page(pages: list):
    return next((p for p in pages if p.get("type") == "page" and "8123" in p.get("url", "")), None)


SYNTH_PINCH_OUT = r"""
(() => {
  const mk = (id, x, y) =>
    new Touch({
      identifier: id,
      target: document.documentElement,
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
      radiusX: 4,
      radiusY: 4,
      rotationAngle: 0,
      force: 1,
    });
  const y = 540;
  const spread = 180;
  const t0 = mk(1, 960 - spread / 2, y);
  const t1 = mk(2, 960 + spread / 2, y);
  document.dispatchEvent(
    new TouchEvent('touchstart', {
      bubbles: true,
      cancelable: true,
      touches: [t0, t1],
      targetTouches: [t0, t1],
      changedTouches: [t0, t1],
    }),
  );
  const widen = 220;
  const t0b = mk(1, 960 - widen, y);
  const t1b = mk(2, 960 + widen, y);
  document.dispatchEvent(
    new TouchEvent('touchmove', {
      bubbles: true,
      cancelable: true,
      touches: [t0b, t1b],
      targetTouches: [t0b, t1b],
      changedTouches: [t0b, t1b],
    }),
  );
  document.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t0b, t1b] }));
  return { startDist: spread, endDist: widen * 2 };
})();
"""


def main() -> int:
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
    cdp_eval(ws, 2, "delete window.__kioskMuralPinchVer; delete window.__kioskMuralPinchBoot;")
    cdp_eval(ws, 3, INJECT)
    ws.close()

    out = {"injected": True, "pinch_ver": 2, "url": page.get("url", "")[:100]}
    if os.environ.get("KIOSK_PINCH_SELFTEST") == "1":
        subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-set-page-scale.py"), "2.5"], check=False)
        time.sleep(0.3)
        ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=20)
        before = cdp_eval(ws, 4, "window.visualViewport&&window.visualViewport.scale")
        cdp_eval(ws, 5, SYNTH_PINCH_OUT)
        time.sleep(0.5)
        after = cdp_eval(ws, 6, "window.visualViewport&&window.visualViewport.scale")
        ws.close()
        out["selftest"] = {"before": before, "after": after}
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())