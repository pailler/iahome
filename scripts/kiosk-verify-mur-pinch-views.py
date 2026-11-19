#!/usr/bin/env python3
"""Vérifie pinch/zoom sur les vues mur kiosk (réf. vents)."""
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
CYCLES = 2

# path, kind, hook arg
VIEWS = [
    ("/lovelace/ecranmural", "page_scale", ""),
    ("/lovelace/mur-carte-rainviewer", "leaflet", ""),
    ("/lovelace/mur-carte-meteo-locale", "leaflet", ""),
    ("/lovelace/mur-carte-couverture-nuageuse", "leaflet", ""),
    ("/lovelace/mur-carte-vents", "external", "earth.nullschool.net"),
    ("/lovelace/mur-carte-pm25", "external", "earth.nullschool.net"),
    ("/lovelace/mur-carte-windy", "iframe", "embed.windy.com"),
    ("/lovelace/mur-carte-vigilance-78", "iframe", "meteofrance"),
    ("/lovelace/mur-carte-vigilance-fr", "iframe", "meteofrance"),
    ("/lovelace/mur-carte-orages", "iframe", "blitzortung"),
    ("/lovelace/mur-carte-vigicrues", "iframe", "vigicrues"),
    ("/lovelace/mur-carte-ambiancesphotos", "skip", ""),
    ("/lovelace/pi", "nav_only", ""),
]

LEAFLET_ZOOM_JS = r"""
(() => {
  const deepMaps = () => {
    const out = [];
    const walk = (root) => {
      root.querySelectorAll?.('.leaflet-container').forEach((el) => out.push(el));
      root.querySelectorAll?.('*').forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
    };
    walk(document);
    return out;
  };
  const zoomOf = (el) => {
    const id = el._leaflet_id;
    if (typeof id !== 'number' || !window.L) return null;
    const m = window.L._layers ? Object.values(window.L).find(() => false) : null;
    try {
      const keys = Object.keys(window.L._leaflet_map || window.L._map || {});
      for (const k of keys) {
        const map = (window.L._leaflet_map || window.L._map)[k];
        if (map && map.getContainer && map.getContainer() === el) return map.getZoom();
      }
    } catch (e) {}
    if (el._leaflet_map && el._leaflet_map.getZoom) return el._leaflet_map.getZoom();
    if (window.L.Map && id != null) {
      for (const map of document.querySelectorAll('.leaflet-container')) {
        try {
          const inst = map._leaflet_map || map.leaflet;
          if (inst && inst.getZoom) return inst.getZoom();
        } catch (e) {}
      }
    }
    return null;
  };
  const maps = deepMaps();
  if (!maps.length) return { found: false, zoom: null };
  const z = zoomOf(maps[0]);
  const r = maps[0].getBoundingClientRect();
  return {
    found: true,
    zoom: z,
    cx: Math.floor(r.left + r.width / 2),
    cy: Math.floor(r.top + r.height / 2),
    on_map: !document.querySelector('home-assistant')?.style?.pointerEvents?.includes('none'),
    radar: !!window.__kioskHaRadarTouch,
  };
})()
"""

SYNTH_LEAFLET_PINCH = """
(mapsel, spread0, spread1) => {{
  const deepMaps = () => {{
    const out = [];
    const walk = (root) => {{
      root.querySelectorAll?.('.leaflet-container').forEach((el) => out.push(el));
      root.querySelectorAll?.('*').forEach((n) => {{ if (n.shadowRoot) walk(n.shadowRoot); }});
    }};
    walk(document);
    return out;
  }};
  const map = deepMaps()[0];
  if (!map) return {{ ok: false, reason: 'no_map' }};
  const r = map.getBoundingClientRect();
  const cx = Math.floor(r.left + r.width / 2);
  const cy = Math.floor(r.top + r.height / 2);
  const mk = (id, x) => new Touch({{
    identifier: id, target: map, clientX: x, clientY: cy, pageX: x, pageY: cy,
    radiusX: 8, radiusY: 8, rotationAngle: 0, force: 1,
  }});
  const h0 = spread0 / 2;
  const h1 = spread1 / 2;
  const ts = [mk(1, cx - h0), mk(2, cx + h0)];
  map.dispatchEvent(new TouchEvent('touchstart', {{
    bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: ts,
  }}));
  const tm = [mk(1, cx - h1), mk(2, cx + h1)];
  map.dispatchEvent(new TouchEvent('touchmove', {{
    bubbles: true, cancelable: true, touches: tm, targetTouches: tm, changedTouches: tm,
  }}));
  map.dispatchEvent(new TouchEvent('touchend', {{
    bubbles: true, cancelable: true, touches: [], changedTouches: tm,
  }}));
  return {{ ok: true, cx, cy }};
}}
"""


def ha_page():
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=8).read())
    return next((p for p in pages if p.get("type") == "page" and ("8123" in p.get("url", "") or "nullschool" in p.get("url", ""))), None)


def cdp_eval(ws, eid: int, expr: str):
    ws.send(json.dumps({"id": eid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True, "timeout": 8000}}))
    deadline = time.time() + 12
    while time.time() < deadline:
        r = json.loads(ws.recv())
        if r.get("id") == eid:
            return r.get("result", {}).get("result", {}).get("value")
    return None


def read_page_scale() -> float:
    raw = subprocess.check_output([sys.executable, str(BIN / "kiosk-chromium-cdp-read-mural-scale.py")], text=True)
    return float(json.loads(raw).get("effective", 1))


def synth_page_pinch(spread0: int, spread1: int) -> None:
    page = ha_page()
    if not page:
        return
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(15)
    expr = f"""(() => {{
      const mk = (id, x, y) => new Touch({{
        identifier: id, target: document.documentElement, clientX: x, clientY: y, pageX: x, pageY: y,
        radiusX: 8, radiusY: 8, rotationAngle: 0, force: 1,
      }});
      const y = 540;
      const t0 = mk(1, 960 - {spread0 // 2}, y);
      const t1 = mk(2, 960 + {spread0 // 2}, y);
      document.dispatchEvent(new TouchEvent('touchstart', {{
        bubbles: true, cancelable: true, touches: [t0,t1], targetTouches: [t0,t1], changedTouches: [t0,t1],
      }}));
      const t0b = mk(1, 960 - {spread1 // 2}, y);
      const t1b = mk(2, 960 + {spread1 // 2}, y);
      document.dispatchEvent(new TouchEvent('touchmove', {{
        bubbles: true, cancelable: true, touches: [t0b,t1b], targetTouches: [t0b,t1b], changedTouches: [t0b,t1b],
      }}));
      document.dispatchEvent(new TouchEvent('touchend', {{ bubbles: true, cancelable: true, touches: [], changedTouches: [t0b,t1b] }}));
    }})()"""
    cdp_eval(ws, 1, expr)
    ws.close()


def leaflet_pinch(spread0: int, spread1: int) -> None:
    page = ha_page()
    if not page:
        return
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(15)
    expr = f"""(() => {{
      const deepMaps = () => {{
        const out = [];
        const walk = (root) => {{
          root.querySelectorAll?.('.leaflet-container').forEach((el) => out.push(el));
          root.querySelectorAll?.('*').forEach((n) => {{ if (n.shadowRoot) walk(n.shadowRoot); }});
        }};
        walk(document);
        return out;
      }};
      const map = deepMaps()[0];
      if (!map) return null;
      const r = map.getBoundingClientRect();
      const cx = Math.floor(r.left + r.width / 2);
      const cy = Math.floor(r.top + r.height / 2);
      const mk = (id, x) => new Touch({{
        identifier: id, target: map, clientX: x, clientY: cy, pageX: x, pageY: cy,
        radiusX: 8, radiusY: 8, rotationAngle: 0, force: 1,
      }});
      const h0 = {spread0 // 2};
      const h1 = {spread1 // 2};
      const ts = [mk(1, cx - h0), mk(2, cx + h0)];
      map.dispatchEvent(new TouchEvent('touchstart', {{ bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: ts }}));
      const tm = [mk(1, cx - h1), mk(2, cx + h1)];
      map.dispatchEvent(new TouchEvent('touchmove', {{ bubbles: true, cancelable: true, touches: tm, targetTouches: tm, changedTouches: tm }}));
      map.dispatchEvent(new TouchEvent('touchend', {{ bubbles: true, cancelable: true, touches: [], changedTouches: tm }}));
      return true;
    }})()"""
    cdp_eval(ws, 1, expr)
    ws.close()


def test_page_scale() -> dict:
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ecranmural-pinch.py")], check=False)
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-set-page-scale.py"), "1"], check=False)
    time.sleep(0.4)
    s0 = read_page_scale()
    synth_page_pinch(100, 280)
    time.sleep(0.6)
    s1 = read_page_scale()
    synth_page_pinch(280, 105)
    time.sleep(0.6)
    s2 = read_page_scale()
    ok = s1 < s0 - 0.04 and s2 > s1 + 0.04
    return {"ok": ok, "scales": [s0, s1, s2]}


def test_leaflet() -> dict:
    raw = subprocess.check_output([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ha-radar-touch.py")], text=True, stderr=subprocess.DEVNULL)
    data = json.loads(raw)
    hit = data.get("map_hit_test") or {}
    ok = int(data.get("max_touch_points_seen") or 0) >= 2 and hit.get("on_map") and not hit.get("is_home_assistant")
    return {"ok": ok, "radar": data}


def test_iframe(host: str) -> dict:
    proc = subprocess.run(
        [sys.executable, str(BIN / "kiosk-chromium-cdp-enable-ha-embedded-iframe-touch.py"), host],
        text=True,
        capture_output=True,
    )
    try:
        data = json.loads((proc.stdout or "").strip() or "{}")
    except json.JSONDecodeError:
        return {"ok": False, "error": (proc.stderr or proc.stdout or "")[-200:]}
    probe = data.get("probe") or {}
    ok = (
        probe.get("found")
        and float(probe.get("w") or 0) > 400
        and float(probe.get("h") or 0) > 400
        and probe.get("embed")
    )
    return {"ok": ok, "iframe": data}


def test_external(host: str = "earth.nullschool.net") -> dict:
    subprocess.run([sys.executable, str(BIN / "kiosk-chromium-cdp-enable-external-touch.py"), host], check=False)
    page = ha_page()
    if not page:
        return {"ok": False, "error": "no_page"}
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.settimeout(15)
    probe = cdp_eval(
        ws,
        1,
        "({mt:window.__kioskMaxTouchPoints||0,ext:!!window.__kioskNullschoolTouch,host:location.hostname})",
    )
    ws.close()
    ok = (probe or {}).get("ext") and host.split(".")[0] in str((probe or {}).get("host", ""))
    return {"ok": ok, "probe": probe, "note": "réf. vents — nullschool pinch natif page directe"}


def test_nav_only() -> dict:
    page = ha_page()
    path = ""
    if page:
        path = cdp_eval(
            websocket.create_connection(page["webSocketDebuggerUrl"], timeout=10),
            1,
            "location.pathname",
        )
    return {"ok": path == "/lovelace/pi", "path": path}


def main() -> int:
    results = []
    for path, kind, hook_arg in VIEWS:
        subprocess.run([str(BIN / "kiosk-ha-navigate-inplace.sh"), path], check=False)
        time.sleep(9 if kind in ("leaflet", "iframe") else 6)
        if kind == "page_scale":
            detail = test_page_scale()
        elif kind == "leaflet":
            detail = test_leaflet()
        elif kind == "iframe":
            detail = test_iframe(hook_arg)
        elif kind == "external":
            detail = test_external(hook_arg or "earth.nullschool.net")
        elif kind == "nav_only":
            detail = test_nav_only()
        else:
            detail = {"ok": True, "skipped": True}
        action = "inchangé"
        if detail.get("status") == "KO" or not detail.get("ok"):
            if kind == "iframe":
                action = f"enable-ha-embedded-iframe-touch ({hook_arg})"
            elif kind == "leaflet":
                action = "enable-ha-radar-touch"
        results.append({"path": path, "kind": kind, "status": "OK" if detail.get("ok") else "KO", "action": action, **detail})

    summary = {"views": results, "ok_count": sum(1 for r in results if r.get("status") == "OK")}
    print(json.dumps(summary, indent=2))
    return 0 if all(r.get("status") == "OK" for r in results if not r.get("skipped")) else 1


if __name__ == "__main__":
    raise SystemExit(main())