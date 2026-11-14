// Passe la vue Lovelace ecranmural en layout sections (4 colonnes), comme dashboard-principal.
// Les 4 vertical-stack deviennent 4 colonnes ; cartes hors stack (ex. Atmo France) → colonne 4.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const envHa = readFileSync('.env.home-assistant', 'utf8');
const token = (envHa.match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant (.env.home-assistant)');
  process.exit(1);
}

function migrateEcranmuralView(view) {
  if (view.path !== 'ecranmural') return { view, changed: false };

  const already =
    view.type === 'sections' &&
    view.max_columns === 4 &&
    Array.isArray(view.sections) &&
    view.sections.length === 4;
  if (already) {
    return { view, changed: false, reason: 'déjà sections 4 colonnes' };
  }

  const cards = view.cards || [];
  const stacks = cards.filter((c) => c.type === 'vertical-stack');
  const loose = cards.filter((c) => c.type !== 'vertical-stack');

  if (stacks.length < 4) {
    console.warn(`Attention: ${stacks.length} vertical-stack (attendu 4)`);
  }

  const cols = stacks.slice(0, 4);
  while (cols.length < 4) {
    cols.push({ type: 'vertical-stack', cards: [] });
  }

  const sections = cols.map((stack, idx) => {
    const gridCards = idx === 3 && loose.length ? [stack, ...loose] : [stack];
    return { type: 'grid', cards: gridCards };
  });

  const { cards: _drop, sections: _oldSec, ...keep } = view;
  const next = {
    ...keep,
    type: 'sections',
    max_columns: 4,
    sections,
  };
  return { view: next, changed: true };
}

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;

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

const cmd = (type, payload = {}) => {
  const id = ++msgId;
  return new Promise((res, rej) => {
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });
};

const url_path = 'lovelace';
let cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'ecranmural');
if (idx < 0) {
  console.error('Vue ecranmural introuvable');
  process.exit(1);
}

const before = views[idx];
const { view, changed, reason } = migrateEcranmuralView(before);
if (!changed) {
  console.log('ecranmural:', reason || 'aucun changement');
  ws.close();
  process.exit(0);
}

views[idx] = view;
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });

console.log(
  'ecranmural migré:',
  `masonry(${before.cards?.length ?? 0} cartes)`,
  '→',
  `sections max_columns=4 (${view.sections.length} colonnes)`,
);
ws.close();