#!/usr/bin/env python3
"""Bouton Accueil (coin) → /lovelace/ecranmural — HA, cartes radar, nullschool."""
import json
import sys
import urllib.request

try:
    import websocket  # type: ignore
except ImportError:
    sys.exit(2)

INJECT = r"""
(() => {
  window.__kioskAccueilBtn = 1;
  const pollBase = 'http://127.0.0.1:8765';
  const houseSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path fill="#22c55e" d="M12 3 3 10.5V20a1 1 0 0 0 1 1h5v-7h6v7h5a1 1 0 0 0 1-1v-9.5L12 3z"/></svg>';
  const btnStyle = [
    'position:fixed',
    'top:8px',
    'right:8px',
    'z-index:2147483647',
    'width:64px',
    'height:64px',
    'padding:0',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'line-height:0',
    'background:rgba(20,24,36,.88)',
    'border:2px solid rgba(34,197,94,.55)',
    'border-radius:14px',
    'box-shadow:0 3px 16px rgba(0,0,0,.45)',
    'touch-action:manipulation',
    'pointer-events:auto',
    'cursor:pointer',
    '-webkit-tap-highlight-color:transparent',
  ].join(';');
  const goHome = () => {
    fetch(pollBase + '/triple-tap-ecranmural', { method: 'POST', credentials: 'omit', mode: 'cors' }).catch(() => {});
  };
  const mk = () => {
    let btn = document.getElementById('kiosk-accueil-btn');
    if (btn) {
      btn.textContent = '';
      btn.innerHTML = houseSvg;
      btn.style.cssText = btnStyle;
      return btn;
    }
    btn = document.createElement('button');
    btn.id = 'kiosk-accueil-btn';
    btn.type = 'button';
    btn.textContent = '';
    btn.setAttribute('aria-label', 'Retour tableau mural');
    btn.innerHTML = houseSvg;
    btn.style.cssText = btnStyle;
    const fire = (e) => {
      e.preventDefault();
      e.stopPropagation();
      goHome();
    };
    btn.addEventListener('click', fire, { capture: true });
    btn.addEventListener('touchend', fire, { passive: false, capture: true });
    (document.documentElement || document.body).appendChild(btn);
    return btn;
  };
  window.__kioskAccueilEnsure = mk;
  mk();
})();
"""


def find_page(pages: list):
    ha = next(
        (p for p in pages if p.get("type") == "page" and "192.168.1.51" in p.get("url", "")),
        None,
    )
    if ha:
        return ha
    return next(
        (
            p
            for p in pages
            if p.get("type") == "page" and (p.get("url", "").startswith("http") or p.get("title") == "Home Assistant")
        ),
        None,
    )


def cdp_recv(ws, expect_id: int):
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == expect_id:
            return r


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    r = cdp_recv(ws, mid)
    return r.get("result", {}).get("result", {}).get("value")


def main() -> int:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_page(pages)
    if not page:
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=10)
    ws.settimeout(12)
    note = page.get("url", "")[:100]
    try:
        existing = cdp_eval(ws, 1, "!!document.getElementById('kiosk-accueil-btn')")
        if existing:
            ws.close()
            print(json.dumps({"accueil_button": True, "url": note, "source": "extension_or_prior"}))
            return 0
        ok = cdp_eval(ws, 2, INJECT + "; !!document.getElementById('kiosk-accueil-btn');")
    except Exception as exc:
        ws.close()
        print(json.dumps({"accueil_button": False, "url": note, "skipped": "cdp_busy", "error": type(exc).__name__}))
        return 0
    ws.close()
    print(json.dumps({"accueil_button": bool(ok), "url": note}))
    return 0 if ok else 0


if __name__ == "__main__":
    raise SystemExit(main())