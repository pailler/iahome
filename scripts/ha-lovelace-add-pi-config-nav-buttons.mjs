// Boutons Intégrations + Automatisations dans « Dashboards HA » (vue pi).
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';

const NAV_BUTTONS = [
  {
    primary: 'Intégrations',
    path: '/config/integrations',
    trackId: 'config-integrations',
    icon: 'mdi:puzzle',
  },
  {
    primary: 'Automatisations',
    path: '/config/automation/dashboard',
    trackId: 'config-automation',
    icon: 'mdi:robot',
  },
];

const MUSIC_ASSISTANT_PATH = '/d5369777_music_assistant';

const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant dans .env.home-assistant');
  process.exit(1);
}

const NAV_ACCENT = '#f59e0b';
const NAV_ACCENT2 = '#d97706';

function cardTint() {
  return (
    `ha-card {\n` +
    `  border-radius: 18px;\n` +
    `  border-left: 5px solid ${NAV_ACCENT};\n` +
    `  background: linear-gradient(145deg, ${NAV_ACCENT}28 0%, ${NAV_ACCENT2}12 45%, var(--card-background-color) 100%);\n` +
    `  box-shadow: 0 4px 14px ${NAV_ACCENT}22;\n` +
    `}\n` +
    `.card-header {\n` +
    `  color: ${NAV_ACCENT};\n` +
    `  font-weight: 600;\n` +
    `}\n`
  );
}

function activeBlink(trackId) {
  return (
    `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\nha-card {\n` +
    `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
    `  border: 2px solid ${NAV_ACCENT} !important;\n` +
    `  box-shadow: 0 0 22px ${NAV_ACCENT}aa;\n` +
    `}\n{% endif %}\n@keyframes mur-active-pulse {\n` +
    `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
    `  50% { opacity: 0.92; filter: brightness(1.12); }\n` +
    `}\n`
  );
}

function buildNavCard({ primary, path, trackId, icon }) {
  return {
    type: 'custom:mushroom-template-card',
    primary,
    secondary: 'Panneau Home Assistant',
    icon,
    icon_color: NAV_ACCENT,
    layout: 'horizontal',
    tap_action: {
      action: 'call-service',
      service: 'script.mural_naviguer_mur',
      data: { path, ecran_id: trackId },
    },
    card_mod: { style: cardTint() + activeBlink(trackId) },
  };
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

function isMusicAssistantCard(card) {
  return card?.tap_action?.data?.path === MUSIC_ASSISTANT_PATH;
}

function matchesNavButton(card, btn) {
  if (!card || card.type !== 'custom:mushroom-template-card') return false;
  const path = card.tap_action?.data?.path;
  const trackId = card.tap_action?.data?.ecran_id;
  return path === btn.path || trackId === btn.trackId || card.primary === btn.primary;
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

function snapshotProtected(cards) {
  let floorplan = null;
  let musicAssistant = null;
  for (const c of cards || []) {
    if (isFloorplanNavCard(c)) floorplan = JSON.stringify(c);
    if (isMusicAssistantCard(c)) musicAssistant = JSON.stringify(c);
  }
  return { floorplan, musicAssistant };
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

const before = snapshotProtected(stack.cards);

let insertAfter = stack.cards.length - 1;
const maIdx = stack.cards.findIndex(isMusicAssistantCard);
if (maIdx >= 0) insertAfter = maIdx;

for (const btn of NAV_BUTTONS) {
  const card = buildNavCard(btn);
  const existingIdx = stack.cards.findIndex((c) => matchesNavButton(c, btn));
  if (existingIdx >= 0) {
    stack.cards[existingIdx] = card;
    console.log(`Carte « ${btn.primary} » mise à jour (index ${existingIdx})`);
  } else {
    insertAfter += 1;
    stack.cards.splice(insertAfter, 0, card);
    console.log(`Carte « ${btn.primary} » ajoutée (index ${insertAfter})`);
  }
}

await cmd('lovelace/config/save', { url_path, config: cfg });
const verify = await cmd('lovelace/config', { url_path, force: true });
const pi = verify.views.find((v) => v.path === 'pi');
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(pi, null, 2));

const stack2 = findDashboardsStack(pi.sections);
const after = snapshotProtected(stack2?.cards || []);

const taps = {};
for (const btn of NAV_BUTTONS) {
  const card = (stack2?.cards || []).find((c) => matchesNavButton(c, btn));
  taps[btn.primary] = card?.tap_action?.data;
}

ws.close();

console.log('Chemins confirmés:', NAV_BUTTONS.map((b) => `${b.primary} → ${b.path}`).join(' ; '));
console.log('tap_action:', JSON.stringify(taps));
console.log('floorplan inchangé:', before.floorplan === after.floorplan);
console.log('Music Assistant inchangé:', before.musicAssistant === after.musicAssistant);

if (before.floorplan !== after.floorplan) {
  console.error('ERREUR: Plan 3D modifié');
  process.exit(2);
}
if (before.musicAssistant !== after.musicAssistant) {
  console.error('ERREUR: Music Assistant modifié');
  process.exit(3);
}