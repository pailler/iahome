(() => {
  if (!/\/lovelace\/ecranmural/.test(location.pathname)) return;
  const pollBase = 'http://127.0.0.1:8765';
  const PINCH_VER = 3;
  const trackedScale = () => {
    const t = window.__kioskMuralScale;
    if (typeof t === 'number' && t > 0) return t;
    return 1;
  };
  const applyVisualScale = (s) => {
    const clamped = Math.min(4, Math.max(0.5, s));
    window.__kioskMuralScale = clamped;
    const html = document.documentElement;
    if (Math.abs(clamped - 1) < 0.02) {
      html.style.removeProperty('transform');
      html.style.removeProperty('transform-origin');
      html.style.removeProperty('width');
      html.style.removeProperty('height');
      return clamped;
    }
    html.style.transform = 'scale(' + clamped + ')';
    html.style.transformOrigin = 'top left';
    html.style.width = 100 / clamped + '%';
    html.style.height = 100 / clamped + '%';
    return clamped;
  };
  const dist = (t) => {
    const a = t[0];
    const b = t[1];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  const postScale = (next, force) => {
    const clamped = applyVisualScale(next);
    const now = Date.now();
    if (!force && now - (window.__kioskMuralLastPost || 0) < 50) return clamped;
    window.__kioskMuralLastPost = now;
    fetch(pollBase + '/mural-scale?scale=' + encodeURIComponent(String(clamped)), {
      method: 'POST',
      credentials: 'omit',
      mode: 'cors',
    }).catch(() => {});
    return clamped;
  };
  const boot = () => {
    applyVisualScale(trackedScale());
    let baseDist = 0;
    let baseScale = 1;
    let pinchActive = false;
    const onStart = (e) => {
      if (e.touches.length >= 2) {
        window.__kioskMuralTwoFinger = 1;
        baseDist = dist(e.touches);
        baseScale = trackedScale();
        pinchActive = true;
      } else if (e.touches.length < 2) {
        pinchActive = false;
        if (e.touches.length === 0) window.__kioskMuralTwoFinger = 0;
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
      if (!e.touches.length) window.__kioskMuralTwoFinger = 0;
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
        applyVisualScale(1);
        fetch(pollBase + '/mural-scale?scale=1', { method: 'POST', credentials: 'omit', mode: 'cors' }).catch(() => {});
      }
    }, 400);
  }
})();