(() => {
  const VER = 1;
  const MIN_COL = '200px';
  const MAX_COL = '240px';
  if (window.__kioskLovelaceColsVer === VER) return;
  window.__kioskLovelaceColsVer = VER;

  function deepSel(sel, root = document) {
    for (const el of root.querySelectorAll('*')) {
      if (el.matches && el.matches(sel)) return el;
      if (el.shadowRoot) {
        const x = deepSel(sel, el.shadowRoot);
        if (x) return x;
      }
    }
    return null;
  }

  const apply = () => {
    if (!/\/lovelace\//.test(location.pathname)) return false;
    const sv = deepSel('hui-sections-view');
    if (!sv) return false;
    const before = sv.style.getPropertyValue('--column-min-width');
    sv.style.setProperty('--column-min-width', MIN_COL);
    sv.style.setProperty('--column-max-width', MAX_COL);
    if (before !== MIN_COL) window.dispatchEvent(new Event('resize'));
    return true;
  };

  if (apply()) return;
  const obs = new MutationObserver(() => {
    if (apply()) obs.disconnect();
  });
  obs.observe(document.documentElement, { subtree: true, childList: true });
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (apply() || tries > 30) clearInterval(timer);
  }, 1000);
})();