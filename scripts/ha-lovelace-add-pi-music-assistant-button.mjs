// Bouton Music Assistant (panneau /d5369777_music_assistant) dans « Dashboards HA » de la vue pi.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const PANEL_PATH = '/d5369777_music_assistant';
const TRACK_ID = 'music-assistant';

const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant dans .env.home-assistant');
  process.exit(1);
}

const NAV_ACCENT = '#f59e0b';
const NAV_ACCENT2 = '#d97706';

const cardTint =
  `ha-card {\n` +
  `  border-radius: 18px;\n` +
  `  border-left: 5px solid ${NAV_ACCENT};\n` +
  `  background: linear-gradient(145deg, ${NAV_ACCENT}28 0%, ${NAV_ACCENT2}12 45%, var(--card-background-color) 100%);\n` +
  `  box-shadow: 0 4px 14px ${NAV_ACCENT}22;\n` +
  `}\n` +
  `.card-header {\n` +
  `  color: ${NAV_ACCENT};\n` +
  `  font-weight: 600;\n` +
  `}\n`;

const activeBlink = `{% if states('input_text.mural_ecran_actif') == '${TRACK_ID}' %}\nha-card {\n` +
  `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  border: 2px solid ${NAV_ACCENT} !important;\n` +
  `  box-shadow: 0 0 22px ${NAV_ACCENT}aa;\n` +
  `}\n{% endif %}\n@keyframes mur-active-pulse {\n` +
  `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
  `  50% { opacity: 0.92; filter: brightness(1.12); }\n` +
  `}\n`;

const MUSIC_ASSISTANT_CARD = {
  type: 'custom:mushroom-template-card',
  primary: 'Music Assistant',
  secondary: 'Panneau Home Assistant',
  icon: 'mdi:music-box-multiple',
  icon_color: NAV_ACCENT,
  layout: 'horizontal',
  tap_action: {
    action: 'call-service',
    service: 'script.mural_naviguer_mur',
    data: { path: PANEL_PATH, ecran_id: TRACK_ID },
  },
  card_mod: { style: cardTint + activeBlink },
};

function isMusicAssistantCard(card) {
  if (!card || card.type !== 'custom:mushroom-template-card') return false;
  const p = String(card.primary || '');
  const path = card.tap_action?.data?.path;
  return /music\s*assistant/i.test(p) || path === PANEL_PATH;
}

function isFloorplanNavCard(card) {
  if (!card || typeof card !== 'object') return false;
  const p = card.primary || '';
  const tap = card.tap_action;
  return (
    /plan\s*3d/i.test(String(p)) ||
    tap?.data?.path === '/lovelace/floorplan' ||
    tap?.data?.ecran_id === 'floorplan'
  );
}

function findDashboardsStack(sections) {
  for (const section of sections || []) {
    for (const card of section.cards || []) {
      if (
        card.type === 'vertical-stack' &&
        (card.cards || []).some((x) => x.primary === 'Dashboards HA')
      ) {
        return card;
      }
    }
  }
  return null;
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
const idx = views.findIndex((v) => v.path === 'pi');
if (idx < 0) {
  console.error('Vue pi introuvable');
  process.exit(1);
}

const stack = findDashboardsStack(views[idx].sections);
if (!stack?.cards) {
  console.error('Colonne Dashboards HA introuvable');
  process.exit(1);
}

let floorplanBefore = null;
for (const c of stack.cards) {
  if (isFloorplanNavCard(c)) floorplanBefore = JSON.stringify(c.tap_action);
}

const existingIdx = stack.cards.findIndex(isMusicAssistantCard);
if (existingIdx >= 0) {
  stack.cards[existingIdx] = { ...MUSIC_ASSISTANT_CARD };
  console.log('Carte Music Assistant mise à jour (index', existingIdx + ')');
} else {
  const musiqueIdx = stack.cards.findIndex((c) => c.primary === 'Musique');
  const insertAt = musiqueIdx >= 0 ? musiqueIdx + 1 : stack.cards.length;
  stack.cards.splice(insertAt, 0, MUSIC_ASSISTANT_CARD);
  console.log('Carte Music Assistant ajoutée à l’index', insertAt);
}

await cmd('lovelace/config/save', { url_path, config: cfg });
const verify = await cmd('lovelace/config', { url_path, force: true });
const pi = verify.views.find((v) => v.path === 'pi');
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(pi, null, 2));

let floorplanAfter = null;
let maTap = null;
const stack2 = findDashboardsStack(pi.sections);
for (const c of stack2?.cards || []) {
  if (isFloorplanNavCard(c)) floorplanAfter = JSON.stringify(c.tap_action);
  if (isMusicAssistantCard(c)) maTap = c.tap_action;
}

ws.close();

console.log('Panneau Music Assistant (chemin kiosque / JWT):', PANEL_PATH);
console.log('tap_action Music Assistant:', JSON.stringify(maTap));
console.log('floorplan inchangé:', floorplanBefore === floorplanAfter);
if (floorplanBefore !== floorplanAfter) {
  console.error('ERREUR: tap_action Plan 3D modifié');
  process.exit(2);
}
if (maTap?.data?.path !== PANEL_PATH) process.exit(3);