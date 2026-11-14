// Vue pi : champ URL site web + bouton plein écran (script.mural_naviguer_mur, URL en path).
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const INPUT_ENTITY = 'input_text.mural_site_web_url';
const TRACK_ID = 'mur-site-web';
const MUSIC_ASSISTANT_PATH = '/d5369777_music_assistant';

const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const VIDEO_ACCENT = '#e63946';
const VIDEO_ACCENT2 = '#c1121f';

const cardTint =
  `ha-card {\n` +
  `  border-radius: 18px;\n` +
  `  border-left: 5px solid ${VIDEO_ACCENT};\n` +
  `  background: linear-gradient(145deg, ${VIDEO_ACCENT}28 0%, ${VIDEO_ACCENT2}12 45%, var(--card-background-color) 100%);\n` +
  `  box-shadow: 0 4px 14px ${VIDEO_ACCENT}22;\n` +
  `}\n` +
  `.card-header {\n  color: ${VIDEO_ACCENT}; font-weight: 600; }\n`;

const activeBlink =
  `{% if states('input_text.mural_ecran_actif') == '${TRACK_ID}' %}\n` +
  `ha-card {\n  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  border: 2px solid ${VIDEO_ACCENT} !important;\n` +
  `  box-shadow: 0 0 22px ${VIDEO_ACCENT}aa;\n}\n{% endif %}\n` +
  `@keyframes mur-active-pulse {\n  0%, 100% { opacity: 1; filter: brightness(1); }\n  50% { opacity: 0.92; filter: brightness(1.12); }\n}\n`;

function isFloorplanNavCard(card) {
  if (!card || typeof card !== 'object') return false;
  return (
    /plan\s*3d/i.test(String(card.primary || '')) ||
    card.tap_action?.data?.path === '/lovelace/floorplan' ||
    card.tap_action?.data?.ecran_id === 'floorplan'
  );
}

function isMusicAssistantCard(card) {
  return card?.tap_action?.data?.path === MUSIC_ASSISTANT_PATH;
}

function findVideoColumn(sections) {
  for (const section of sections || []) {
    for (const card of section.cards || []) {
      if (card.type !== 'vertical-stack') continue;
      if ((card.cards || []).some((c) => c.primary === 'Vidéos & son')) return card;
    }
  }
  return null;
}

function hasSiteWeb(stack) {
  return (stack.cards || []).some(
    (c) =>
      c.entity === INPUT_ENTITY ||
      c.tap_action?.service === 'rest_command.rasp5_kiosk_site_web',
  );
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

async function entityExists(entityId) {
  const r = await fetch(`${HA_URL}/api/states/${entityId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return r.ok;
}

if (!(await entityExists(INPUT_ENTITY))) {
  console.warn(
    'Helper manquant:', INPUT_ENTITY,
    '— recharge packages/kiosk_mur_lovelace.yaml sur Home Assistant',
  );
}

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'pi');
if (idx < 0) process.exit(1);

const stack = findVideoColumn(views[idx].sections);
if (!stack?.cards) {
  console.error('Colonne Vidéos & son introuvable');
  process.exit(1);
}

let floorplanBefore = null;
let maBefore = null;
for (const section of views[idx].sections || []) {
  for (const card of section.cards || []) {
    for (const c of card.cards || []) {
      if (isFloorplanNavCard(c)) floorplanBefore = JSON.stringify(c);
      if (isMusicAssistantCard(c)) maBefore = JSON.stringify(c);
    }
  }
}

if (!hasSiteWeb(stack)) {
  const entitiesIdx = stack.cards.findIndex((c) => c.type === 'entities' && c.entities);
  const insertAt = entitiesIdx >= 0 ? entitiesIdx + 1 : stack.cards.length;
  const newCards = [
    {
      type: 'entities',
      title: 'Ouvrir un site web sur le mur',
      show_header_toggle: false,
      entities: [{ entity: INPUT_ENTITY, name: 'Adresse du site (https://…)' }],
      card_mod: { style: cardTint + activeBlink },
    },
    {
      type: 'custom:mushroom-template-card',
      primary: 'Afficher le site sur le mur',
      secondary: 'Plein écran sur le Raspberry Pi',
      icon: 'mdi:web',
      icon_color: VIDEO_ACCENT,
      layout: 'horizontal',
      tap_action: {
        action: 'call-service',
        service: 'script.mural_afficher_site_web_lovelace',
      },
      card_mod: { style: cardTint + activeBlink },
    },
  ];
  stack.cards.splice(insertAt, 0, ...newCards);
  console.log('Cartes site web ajoutées à index', insertAt);
} else {
  console.log('Cartes site web déjà présentes');
}

await cmd('lovelace/config/save', { url_path, config: cfg });
const verify = await cmd('lovelace/config', { url_path, force: true });
const pi = verify.views.find((v) => v.path === 'pi');
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(pi, null, 2));

ws.close();

console.log('floorplan snapshot preserved:', Boolean(floorplanBefore));
console.log('Music Assistant snapshot preserved:', Boolean(maBefore));