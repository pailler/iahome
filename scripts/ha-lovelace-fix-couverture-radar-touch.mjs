// card_mod : pinch Leaflet — mur-carte-couverture-nuageuse
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const MUR_PATH = 'mur-carte-couverture-nuageuse';
const POINTER_STYLE = `hui-view, hui-panel-view, hui-card, ha-card {
  pointer-events: none !important;
}
.leaflet-container, #map, .map-container, canvas {
  pointer-events: auto !important;
  touch-action: none !important;
}
`;

function walk(cards, fn) {
  for (const c of cards || []) {
    if (!c || typeof c !== 'object') continue;
    fn(c);
    walk(c.cards, fn);
  }
}

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;
const cmd = (type, payload = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });

await new Promise((res) => {
  ws.onopen = res;
});
await new Promise((res, rej) => {
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
    if (msg.type === 'auth_ok') res();
    if (msg.type === 'auth_invalid') rej(new Error('auth_invalid'));
    if (msg.id && queue.has(msg.id)) {
      const { res: r, rej: rj } = queue.get(msg.id);
      queue.delete(msg.id);
      msg.success === false ? rj(new Error(msg.error?.message || 'echec')) : r(msg.result);
    }
  };
});

const cfg = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
const views = cfg.views || [];
const mur = views.find((v) => v.path === MUR_PATH);
if (!mur) {
  console.error('view missing');
  process.exit(1);
}

let ok = false;
walk(mur.cards, (c) => {
  if (c.type !== 'custom:weather-radar-card') return;
  c.card_mod = c.card_mod || {};
  const prev = c.card_mod.style || '';
  if (!prev.includes('pointer-events: none')) {
    c.card_mod.style = prev + '\n' + POINTER_STYLE;
  }
  ok = true;
});

if (!ok) {
  console.error('radar card missing');
  process.exit(1);
}

cfg.views = views;
await cmd('lovelace/config/save', { url_path: 'lovelace', config: cfg });
console.log('OK pointer-events mur-carte-couverture-nuageuse');
ws.close();