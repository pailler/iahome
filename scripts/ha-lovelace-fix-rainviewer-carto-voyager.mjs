// CARTO Voyager raster + clone RainViewer (colonne 3 ecranmural) → mur-carte-rainviewer
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const MUR_VIEW = 'mur-carte-rainviewer';
const VO_URL =
  'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=';

function walk(cards, out) {
  for (const c of cards || []) {
    if (!c || typeof c !== 'object') continue;
    if (c.type === 'custom:weather-radar-card') out.push(c);
    walk(c.cards, out);
    if (Array.isArray(c.sections)) for (const s of c.sections) walk(s.cards, out);
  }
}

function applyVoyagerRaster(card, key) {
  if (!key) throw new Error('carto_api_key manquant sur la carte mur');
  card.map_style = 'Custom';
  card.custom_tile_url = `${VO_URL}${key}`;
  card.custom_tile_attribution = '© CARTO © OpenStreetMap contributors | Radar: RainViewer';
  card.custom_tile_theme = 'light';
}

function panelClone(source) {
  const base = JSON.parse(JSON.stringify(source));
  base.card_mod = {
    style: `ha-card {
  height: calc(100vh - 48px);
  margin: 0;
  border: none;
  box-shadow: none;
}
ha-card #map,
ha-card .map-container {
  min-height: calc(100vh - 80px) !important;
}
`,
  };
  return base;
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
const ecran = views.find((v) => v.path === 'ecranmural');
if (!ecran) {
  console.error('ecranmural missing');
  process.exit(1);
}

const radars = [];
walk(ecran.cards, radars);
if (ecran.sections) for (const s of ecran.sections) walk(s.cards, radars);
const mural =
  radars.find((c) => c.data_source === 'RainViewer-Original') || radars[0];
if (!mural?.carto_api_key) {
  console.error('carto_api_key not on mural radar card (Lovelace storage)');
  process.exit(1);
}

const key = mural.carto_api_key;
let updated = 0;
for (const c of radars) {
  if (c.data_source?.includes('RainViewer')) {
    applyVoyagerRaster(c, key);
    updated += 1;
  }
}

const clone = panelClone(mural);
const rIdx = views.findIndex((v) => v.path === MUR_VIEW);
const view = {
  title: 'Mur — radar RainViewer',
  path: MUR_VIEW,
  icon: 'mdi:radar',
  theme: 'noctis',
  subview: true,
  type: 'panel',
  cards: [clone],
};
if (rIdx < 0) views.push(view);
else views[rIdx] = view;

cfg.views = views;
await cmd('lovelace/config/save', { url_path: 'lovelace', config: cfg });
console.log('carto_voyager_applied', updated, 'rainviewer_cards', 'key_source=lovelace_carto_api_key');
ws.close();