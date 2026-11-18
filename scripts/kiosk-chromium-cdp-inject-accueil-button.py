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
    '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path fill="#22c55e" d="M12 3 3 10.5V20a1 1 0 0 0 1 1h5v-7h6v7h5a1 1 0 0 0 1-1v-9.5L12 3z"/></svg>';
  const goHome = () => {
    fetch(pollBase + '/triple-tap-ecranmural', { method: 'POST', credentials: 'omit', mode: 'cors' }).catch(() => {});
  };
  const mk = () => {
    let btn = document.getElementById('kiosk-accueil-btn');
    if (btn) {
      btn.textContent = '';
      btn.innerHTML = houseSvg;
      return btn;
    }
    btn = document.createElement('button');
    btn.id = 'kiosk-accueil-btn';
    btn.type = 'button';
    btn.textContent = '';
    btn.setAttribute('aria-label', 'Retour tableau mural');
    btn.innerHTML = houseSvg;
    btn.style.cssText = [
      'position:fixed',
      'top:10px',
      'right:10px',
      'z-index:2147483647',
      'width:44px',
      'height:44px',
      'padding:0',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'line-height:0',
      'background:rgba(20,24,36,.82)',
      'border:1px solid rgba(255,255,255,.25)',
      'border-radius:10px',
      'box-shadow:0 2px 12px rgba(0,0,0,.35)',
      'touch-action:manipulation',
      'pointer-events:auto',
      'cursor:pointer',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');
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
  mk();
  const obs = new MutationObserver(() => mk());
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
"""


def find_page(pages: list):
    return next((p for p in pages if p.get("type") == "page"), None)


def cdp_eval(ws, mid: int, expr: str):
    ws.send(json.dumps({"id": mid, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == mid:
            return r.get("result", {}).get("result", {}).get("value")


def main() -> int:
    pages = json.loads(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=5).read())
    page = find_page(pages)
    if not page:
        return 3
    ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=15)
    ws.send(json.dumps({"id": 1, "method": "Page.addScriptToEvaluateOnNewDocument", "params": {"source": INJECT}}))
    while json.loads(ws.recv()).get("id") != 1:
        pass
    ok = cdp_eval(ws, 2, INJECT + "; !!document.getElementById('kiosk-accueil-btn');")
    ws.close()
    print(json.dumps({"accueil_button": bool(ok), "url": page.get("url", "")[:100]}))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())