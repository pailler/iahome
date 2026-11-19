// Bouton visible sur /lovelace/ecranmural → navigation /lovelace/pi.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const PI_PATH = '/lovelace/pi';
const ACCENT = '#22c55e';
const ACCENT2 = '#15803d';

const piNavCard = () => ({
  type: 'custom:mushroom-template-card',
  primary: 'Piloter le mur (télécommande Pi)',
  secondary: 'Ouvrir /lovelace/pi — YouTube, galeries, dashboards',
  icon: 'mdi:cellphone-link',
  icon_color: ACCENT,
  layout: 'horizontal',
  tap_action: {
    action: 'navigate',
    navigation_path: PI_PATH,
  },
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 20px;\n` +
      `  border-left: 6px solid ${ACCENT};\n` +
      `  background: linear-gradient(135deg, ${ACCENT}22 0%, ${ACCENT2}14 55%, var(--card-background-color) 100%);\n` +
      `  box-shadow: 0 8px 22px ${ACCENT}33;\n` +
      `}\n` +
      `mushroom-state-info {\n` +
      `  --primary-text-color: var(--primary-text-color);\n` +
      `  --secondary-text-color: var(--secondary-text-color);\n` +
      `}\n`,
  },
});

function isPiNavCard(c) {
  if (!c || c.type !== 'custom:mushroom-template-card') return false;
  const nav = c.tap_action?.navigation_path;
  const p = String(c.primary || '');
  return nav === PI_PATH || nav === 'pi' || /télécommande\s*pi|lovelace\/pi/i.test(p);
}

function walkCards(cards, found) {
  for (const c of cards || []) {
    if (isPiNavCard(c)) found.found = true;
    if (c.cards) walkCards(c.cards, found);
  }
}

function patchPiNavSecondary(cards) {
  let n = 0;
  const fix = (list) => {
    for (const c of list || []) {
      if (isPiNavCard(c)) {
        const sec = String(c.secondary || '');
        if (/diaporama/i.test(sec) || /YouTube,\s*,/.test(sec)) {
          c.secondary = 'Ouvrir /lovelace/pi — YouTube, galeries, dashboards';
          n++;
        }
      }
      if (c.cards) fix(c.cards);
    }
  };
  fix(cards);
  return n;
}

function patchEcranmural(view) {
  const found = { found: false };
  walkCards(view.cards, found);
  for (const sec of view.sections || []) {
    for (const col of sec.cards || []) walkCards(col.cards, found);
  }
  let secFix = patchPiNavSecondary(view.cards);
  for (const sec of view.sections || []) {
    for (const col of sec.cards || []) secFix += patchPiNavSecondary(col.cards);
  }
  if (found.found) {
    if (secFix) return { view, changed: true, reason: 'secondary pi corrigée' };
    return { view, changed: false, reason: 'bouton pi déjà présent' };
  }

  const headerSection = {
    type: 'grid',
    column_span: 4,
    cards: [piNavCard()],
  };

  if (view.type === 'sections' && Array.isArray(view.sections)) {
    view.sections = [headerSection, ...view.sections];
    return { view, changed: true };
  }

  view.cards = [piNavCard(), ...(view.cards || [])];
  return { view, changed: true };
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

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'ecranmural');
if (idx < 0) {
  console.error('Vue ecranmural introuvable');
  process.exit(1);
}

const { view, changed, reason } = patchEcranmural({ ...views[idx] });
if (!changed) {
  console.log('ecranmural:', reason || 'rien à faire');
  ws.close();
  process.exit(0);
}

views[idx] = view;
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
console.log('ecranmural : bouton →', PI_PATH, 'ajouté (pleine largeur)');
ws.close();