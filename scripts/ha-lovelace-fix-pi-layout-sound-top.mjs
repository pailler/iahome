// Barre son Pi + Bose en haut (sous Accueil vert), sections en pleine largeur.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const hdmiCard = {
  type: 'entities',
  title: 'Son HDMI (mur)',
  show_header_toggle: false,
  state_color: true,
  entities: [
    { entity: 'sensor.mural_pi_hdmi_volume', name: 'Volume actuel' },
    {
      entity: 'input_number.mural_pi_hdmi_volume',
      name: 'Régler',
      type: 'custom:slider-entity-row',
      full_row: true,
    },
    {
      type: 'button',
      name: 'Couper le son',
      icon: 'mdi:volume-off',
      icon_height: '28px',
      tap_action: {
        action: 'call-service',
        service: 'rest_command.rasp5_kiosk_set_pi_mute',
        data: { muted: true },
      },
    },
    {
      type: 'button',
      name: 'Rétablir le son',
      icon: 'mdi:volume-high',
      icon_height: '28px',
      tap_action: {
        action: 'call-service',
        service: 'rest_command.rasp5_kiosk_set_pi_mute',
        data: { muted: false },
      },
    },
  ],
  card_mod: {
    style:
      'ha-card {\n  border-radius: 18px;\n  border-left: 5px solid #2a9d8f;\n  background: linear-gradient(145deg, #2a9d8f28 0%, #1d6f6312 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px #2a9d8f22;\n  height: 100%;\n}\n.card-header {\n  color: #2a9d8f;\n  font-weight: 600;\n}\n',
  },
};

const btCard = {
  type: 'entities',
  title: 'Bose Bluetooth (Pi)',
  show_header_toggle: false,
  entities: [
    {
      entity: 'input_boolean.mural_pi_bluetooth_bose',
      name: 'Son mur → Bose (Bluetooth)',
    },
  ],
  card_mod: {
    style:
      'ha-card {\n  border-radius: 18px;\n  border-left: 5px solid #0ea5e9;\n  background: linear-gradient(145deg, #0ea5e928 0%, #0284c712 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px #0ea5e922;\n  height: 100%;\n}\n.card-header {\n  color: #0ea5e9;\n  font-weight: 600;\n}\n',
  },
};

const boseVolCard = {
  type: 'entities',
  title: 'Volume Bose',
  show_header_toggle: false,
  state_color: true,
  entities: [
    { entity: 'sensor.mural_bose_volume', name: 'Niveau actuel' },
    {
      entity: 'input_number.mural_bose_volume',
      name: 'Régler',
      type: 'custom:slider-entity-row',
      full_row: true,
    },
  ],
  card_mod: {
    style:
      'ha-card {\n  border-radius: 18px;\n  border-left: 5px solid #7b5cff;\n  background: linear-gradient(145deg, #7b5cff28 0%, #5a3fd412 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px #7b5cff22;\n  height: 100%;\n}\n.card-header {\n  color: #7b5cff;\n  font-weight: 600;\n}\n',
  },
};

const soundTopSection = {
  type: 'grid',
  column_span: 4,
  cards: [
    {
      type: 'horizontal-stack',
      card_mod: {
        style:
          'ha-card {\n  background: transparent;\n  box-shadow: none;\n  border: none;\n  margin: 0;\n}\n',
      },
      cards: [hdmiCard, btCard, boseVolCard],
    },
  ],
};

const SOUND_TITLES = new Set(['Son HDMI (mur)', 'Bose Bluetooth (Pi)', 'Volume Bose']);

function stripSoundFromStack(stack) {
  return (stack || []).filter((c) => !SOUND_TITLES.has(c.title));
}

function findVideoStack(sections) {
  for (const section of sections || []) {
    for (const card of section.cards || []) {
      if (card.type !== 'vertical-stack') continue;
      const inner = card.cards || [];
      if (inner.some((c) => c.secondary === 'Colonne 1 · YouTube' || c.primary === 'Vidéos & son')) {
        return { section, column: card, stack: inner };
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
if (idx < 0) process.exit(1);

const view = views[idx];
if (view.type === 'sections' && view.cards) delete view.cards;

const found = findVideoStack(view.sections);
if (found?.stack) {
  found.column.cards = stripSoundFromStack(found.stack);
}

// Retire une ancienne barre son si présente (horizontal-stack avec Son HDMI).
const sections = view.sections || [];
const withoutOldSound = sections.filter((sec) => {
  const hs = sec.cards?.[0];
  if (sec.type !== 'grid' || !hs || hs.type !== 'horizontal-stack') return true;
  const inner = hs.cards || [];
  return !inner.some((c) => c.title === 'Son HDMI (mur)');
});

const headerIdx = withoutOldSound.findIndex(
  (s) => s.column_span === 4 && s.cards?.[0]?.primary === 'Accueil mur (ecranmural)',
);
const insertAt = headerIdx >= 0 ? headerIdx + 1 : 1;
withoutOldSound.splice(insertAt, 0, soundTopSection);

for (const sec of withoutOldSound) {
  if (sec.type === 'grid') sec.column_span = 4;
}

view.sections = withoutOldSound;

await cmd('lovelace/config/save', { url_path, config: cfg });
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(view, null, 2));
ws.close();
console.log(
  'Pi layout: barre son en tête + sections column_span=4',
  withoutOldSound.map((s) => s.cards?.[0]?.type || s.cards?.[0]?.primary).join(' | '),
);