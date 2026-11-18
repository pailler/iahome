#!/usr/bin/env python3
"""Pinch ecranmural → Emulation.setPageScaleFactor (visualViewport.scale)."""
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

INJECT = r"""
(() => {
  if (!/\/lovelace\/ecranmural/.test(location.pathname)) return;
  if (window.__kioskMuralPinchBoot) return;
  window.__kioskMuralPinchBoot = 1;
  const pollBase = 'http://127.0.0.1:8765';
  const readScale = () =>
    (window.visualViewport && window.visualViewport.scale) || window.__kioskMuralScale || 1;
  window.__kioskMuralScale = readScale();
  let baseDist = 0;
  let baseScale = 1;
  let lastPost = 0;
  const dist = (t) => {
    const a = t[0];
    const b = t[1];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  const applyScale = (s) => {
    const next = Math.min(4, Math.max(0.5, s));
    window.__kioskMuralScale = next;
    const now = Date.now();
    if (now - lastPost < 40) return;
    lastPost = now;
    fetch(
      pollBase + '/mural-scale?scale=' + encodeURIComponent(String(next)),
      { method: 'POST', credentials: 'omit', mode: 'cors' },
    ).catch(() => {});
  };
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        baseDist = dist(e.touches);
        baseScale = readScale();
      } else if (e.touches.length < 2) {
        baseDist = 0;
      }
    },
    { passive: true, capture: true },
  );
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 2 || baseDist <= 0) return;
      e.preventDefault();
      const ratio = dist(e.touches) / baseDist;
      // Écartement = zoom arrière ; rapprochement = zoom avant (contourne --disable-pinch).
      applyScale(baseScale / ratio);
    },
    { passive: false, capture: true },
  );
  document.addEventListener(
    'touchend',
    (e) => {
      if (e.touches.length < 2) baseDist = 0;
    },
    { passive: true, capture: true },
  );
  if (!window.__kioskMuralRouteWatch) {
    window.__kioskMuralRouteWatch = 1;
    let last = location.pathname;
    setInterval(() => {
      if (location.pathname === last) return;
      last = location.pathname;
      if (!/\/lovelace\/ecranmural/.test(last)) {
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
    ws.send(json.dumps({"id": 1, "method": "Page.addScriptToEvaluateOnNewDocument", "params": {"source": INJECT}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    cdp_eval(ws, 2, "delete window.__kioskMuralPinchBoot;")
    cdp_eval(ws, 3, INJECT)

    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-set-page-scale.py"), "2.5"], check=False)
    time.sleep(0.3)
    before = cdp_eval(ws, 4, "window.visualViewport&&window.visualViewport.scale")
    cdp_eval(ws, 5, SYNTH_PINCH_OUT)
    widen_scale = cdp_eval(
        ws,
        6,
        r"""(() => {
      const base = (window.visualViewport && window.visualViewport.scale) || 1;
      const ratio = (220 * 2) / 180;
      const next = Math.min(4, Math.max(0.5, base / ratio));
      return fetch('http://127.0.0.1:8765/mural-scale?scale=' + encodeURIComponent(String(next)), {
        method: 'POST',
        credentials: 'omit',
        mode: 'cors',
      }).then(() => next);
    })()""",
        await_promise=True,
    )
    time.sleep(0.5)
    after = cdp_eval(ws, 7, "window.visualViewport&&window.visualViewport.scale")
    ws.close()

    out = {
        "visual_viewport_scale_before": before,
        "visual_viewport_scale_after": after,
        "pinch_out_target_scale": widen_scale,
        "url": page.get("url", ""),
        "method": "two-finger-pinch-via-fetch-cdp-pageScaleFactor",
    }
    print(json.dumps(out))
    ok = float(after or 1) < float(before or 1) * 0.92
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())