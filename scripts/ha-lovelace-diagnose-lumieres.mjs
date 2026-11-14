import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const NATIVE = new Set([
  'markdown',
  'heading',
  'divider',
  'grid',
  'horizontal-stack',
  'vertical-stack',
  'entities',
  'picture-elements',
  'button',
  'entities',
  'entity',
  'gauge',
  'light',
  'thermostat',
  'weather-forecast',
  'history-graph',
  'conditional',
  'section',
]);

function walkCards(obj, path = '') {
  const out = [];
  if (!obj || typeof obj !== 'object') return out;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) out.push(...walkCards(obj[i], `${path}[${i}]`));
    return out;
  }
  const VIEW_TYPES = new Set(['sections', 'masonry', 'panel', 'sidebar']);
  if (typeof obj.type === 'string' && obj.type !== 'grid' && !(path === '' && VIEW_TYPES.has(obj.type))) {
    out.push({
      path,
      type: obj.type,
      entity: obj.entity,
      name: obj.name,
      button_type: obj.button_type,
    });
  }
  if (Array.isArray(obj.cards)) {
    for (let i = 0; i < obj.cards.length; i++) out.push(...walkCards(obj.cards[i], `${path}.cards[${i}]`));
  }
  if (Array.isArray(obj.sections)) {
    for (let i = 0; i < obj.sections.length; i++) out.push(...walkCards(obj.sections[i], `${path}.sections[${i}]`));
  }
  return out;
}

function customTagFromType(type) {
  return type.startsWith('custom:') ? type.slice(7) : null;
}

function resourceCoversTag(tag, resources) {
  const t = tag.toLowerCase();
  const aliases = {
    'bubble-card': ['bubble-card', 'bubble'],
    'mushroom-light-card': ['mushroom', 'mushroom-light-card', 'mushroom.js'],
  };
  const needles = aliases[t] || [t];
  return resources.filter((r) => {
    const u = (r.url || '').toLowerCase();
    return needles.some((n) => u.includes(n));
  });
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

await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true });
  ws.addEventListener('error', () => rej(new Error('ws error')), { once: true });
});

await new Promise((res, rej) => {
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
    if (msg.type === 'auth_ok') res();
    if (msg.type === 'auth_invalid') rej(new Error('auth_invalid'));
    if (msg.id && queue.has(msg.id)) {
      const { res: r, rej: rj } = queue.get(msg.id);
      queue.delete(msg.id);
      msg.success === false ? rj(new Error(JSON.stringify(msg.error))) : r(msg.result);
    }
  });
});

const themes = await cmd('frontend/get_themes');
const resources = await cmd('lovelace/resources');
const dashboards = await cmd('lovelace/dashboards/list');
const cfg = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
const v = cfg.views?.find((x) => x.path === 'lumieres');

console.log('dashboards:', (dashboards?.items || dashboards || []).map((d) => d.url_path).join(', '));
console.log('resources:', resources.length);
for (const r of resources) console.log(' ', r.url);
console.log('themes keys:', Object.keys(themes.themes || {}).join(', ') || '(empty)');
console.log('lumieres theme:', v?.theme);

const cards = walkCards(v || {});
const report = { missing: [], themeInvalid: false, cards };

for (const c of cards) {
  const tag = customTagFromType(c.type);
  if (!tag) {
    if (!NATIVE.has(c.type)) report.missing.push({ reason: 'unknown native type?', ...c });
    continue;
  }
  const hits = resourceCoversTag(tag, resources);
  if (!hits.length) report.missing.push({ reason: 'no lovelace resource', tag, ...c });
}

if (v?.theme && !themes.themes?.[v.theme]) {
  report.themeInvalid = v.theme;
  console.log('INVALID theme on view:', v.theme);
}

console.log('\nCard inventory:', cards.length);
for (const c of cards) console.log(' ', c.type, c.name || c.entity || '');

if (report.missing.length) {
  console.log('\n=== MISSING / INVALID ===');
  for (const m of report.missing) console.log(JSON.stringify(m));
} else console.log('\nAll custom cards have matching resources (heuristic).');

const bubbleNameBadTap = cards.filter(
  (c) =>
    c.type === 'custom:bubble-card' &&
    c.button_type === 'name' &&
    JSON.stringify(v).includes('"tap_action"'),
);
if (bubbleNameBadTap.length) {
  console.log('\nWARN bubble name + tap_action racine:', bubbleNameBadTap.length);
}

writeFileSync('scripts/.lumieres-diagnose.json', JSON.stringify({ themes, resources, report, lumieres: v }, null, 2));
ws.close();

if (report.themeInvalid || report.missing.length) process.exit(2);