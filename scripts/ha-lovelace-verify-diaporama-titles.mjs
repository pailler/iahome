import { readFileSync } from 'node:fs';
const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const q = new Map();
let id = 0;
const cmd = (t, p = {}) =>
  new Promise((r, j) => {
    const i = ++id;
    q.set(i, { r, j });
    ws.send(JSON.stringify({ id: i, type: t, ...p }));
  });
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
  if (m.type === 'auth_ok')
    cmd('lovelace/config', { url_path: 'lovelace', force: true }).then((cfg) => {
      const hits = [];
      const walk = (o, ctx) => {
        if (!o || typeof o !== 'object') return;
        if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${ctx}[${i}]`));
        for (const k of ['title', 'primary', 'secondary', 'name']) {
          const v = o[k];
          if (typeof v === 'string' && /diaporama/i.test(v) && !/nas-diaporama|mur-diaporama/i.test(v))
            hits.push(`${ctx}.${k}: ${v}`);
        }
        for (const [k, v] of Object.entries(o)) if (typeof v === 'object') walk(v, `${ctx}.${k}`);
      };
      walk(cfg, 'cfg');
      console.log(hits.length ? hits.join('\n') : 'OK: aucun libellé carte avec diaporama (hors chemins)');
      ws.close();
    });
  if (m.id && q.has(m.id)) {
    const { r, j } = q.get(m.id);
    q.delete(m.id);
    m.success === false ? j(m.error) : r(m.result);
  }
};