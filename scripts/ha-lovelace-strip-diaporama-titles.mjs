// Retire le mot « diaporama » des titres/libellés visibles Lovelace (dashboard lovelace).
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

export function stripDiaporama(s) {
  if (typeof s !== 'string' || !/diaporama/i.test(s)) return s;
  if (/nas-diaporama|mur-diaporama|\/local\/|\/lovelace\//i.test(s)) return s;
  let t = s.replace(/\bdiaporamas?\b/gi, ' ');
  t = t.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
  t = t.replace(/\ble\s+des\b/gi, 'les');
  return t;
}

const FIELDS = ['title', 'primary', 'secondary', 'name', 'content', 'header'];
const changed = [];

function walk(obj, path = '') {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, i) => walk(item, `${path}[${i}]`));
    return;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (FIELDS.includes(k) && typeof v === 'string') {
      const n = stripDiaporama(v);
      if (n !== v) {
        changed.push({ path: `${path}.${k}`, from: v, to: n });
        obj[k] = n;
      }
    } else if (typeof v === 'object') walk(v, `${path}.${k}`);
  }
}

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const q = new Map();
let id = 0;
const cmd = (type, payload = {}) =>
  new Promise((r, j) => {
    const i = ++id;
    q.set(i, { r, j });
    ws.send(JSON.stringify({ id: i, type, ...payload }));
  });

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
  if (m.type === 'auth_ok')
    cmd('lovelace/config', { url_path: 'lovelace', force: true }).then(async (cfg) => {
      walk(cfg);
      if (changed.length) await cmd('lovelace/config/save', { url_path: 'lovelace', config: cfg });
      const summary = changed.slice(0, 40).map((c) => `· ${c.from} → ${c.to}`);
      writeFileSync(
        'scripts/.lovelace-diaporama-strip-log.json',
        JSON.stringify({ changed, count: changed.length }, null, 2),
      );
      console.log(`${changed.length} libellé(s) mis à jour`);
      for (const line of summary) console.log(line);
      if (changed.length > 40) console.log(`… +${changed.length - 40} autres (voir .lovelace-diaporama-strip-log.json)`);
      ws.close();
    });
  if (m.id && q.has(m.id)) {
    const { r, j } = q.get(m.id);
    q.delete(m.id);
    m.success === false ? j(m.error) : r(m.result);
  }
};