// Salon seul : carré 2×2, 4 cases égales (sans mod-card imbriqué).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const ENTITY = 'light.salon_lumiere';
const ICON = 'mdi:track-light';

/** Hauteur fixe par case = carré 2×2 homogène */
const CELL_PX = 276;
const FRAME_W = CELL_PX * 2 + 14;
const GAP = 14;

const cellStyle = (extra = '') => ({
  style:
    `ha-card { height: ${CELL_PX}px !important; max-height: ${CELL_PX}px !important; margin: 0 !important; overflow: auto !important; box-sizing: border-box !important; }\n` +
    extra,
});

// Compact : aucune option exotique (card_mod retiré — peut déclencher « Erreur de configuration »).
const compactCard = () => ({
  type: 'custom:compact-light-card',
  entity: ENTITY,
  name: 'Compact',
  icon: ICON,
  height: 72,
  font_size: 15,
  glow: true,
});

const lightEntityCard = () => ({
  type: 'custom:light-entity-card',
  entity: ENTITY,
  header: 'Light Entity',
  shorten_cards: true,
  consolidate_entities: true,
  brightness: true,
  color_temp: false,
  color_wheel: false,
  full_width_sliders: true,
  show_slider_percent: true,
  card_mod: cellStyle(),
});

// Luma : retirer theme / show_header / layout (invalides ou obsolètes).
const lumaCard = () => ({
  type: 'custom:luma-control-card',
  title: 'Luma',
  theme_mode: 'auto',
  show_eyebrow: false,
  show_title: false,
  show_automation: false,
  ambient_glow: false,
  lights: [{ entity: ENTITY, name: 'Salon', icon: ICON }],
  card_mod: cellStyle('luma-control-card { display: block; }\n'),
});

// Bubble : sans tap_action ni show_attribute ; layout normal pour tenir dans la case.
const bubbleCard = () => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'slider',
  entity: ENTITY,
  name: 'Bubble',
  icon: ICON,
  card_layout: 'normal',
  show_icon: true,
  card_mod: cellStyle(
    'ha-card { display: flex !important; align-items: center !important; justify-content: center !important; }\n',
  ),
});

const salonSquare = () => ({
  type: 'vertical-stack',
  cards: [
    {
      type: 'horizontal-stack',
      cards: [compactCard(), lightEntityCard()],
    },
    {
      type: 'horizontal-stack',
      cards: [lumaCard(), bubbleCard()],
    },
  ],
  card_mod: {
    style:
      `:host { display: block !important; width: min(100%, ${FRAME_W}px) !important; margin: 0 auto !important; }\n` +
      `ha-card {\n` +
      `  width: min(100%, ${FRAME_W}px) !important;\n` +
      `  height: ${CELL_PX * 2 + GAP}px !important;\n` +
      `  margin: 0 auto 16px !important;\n` +
      `  padding: ${GAP / 2}px !important;\n` +
      `  box-sizing: border-box !important;\n` +
      `  border: 2px solid var(--divider-color) !important;\n` +
      `  border-radius: 14px !important;\n` +
      `  overflow: hidden !important;\n` +
      `}\n` +
      '#root { height: 100% !important; min-height: 0 !important; box-sizing: border-box !important; }\n' +
      '#root hui-vertical-stack-card { height: 100% !important; gap: ' +
      GAP +
      'px !important; justify-content: space-between !important; }\n' +
      '#root hui-horizontal-stack-card { height: ' +
      CELL_PX +
      'px !important; min-height: ' +
      CELL_PX +
      'px !important; max-height: ' +
      CELL_PX +
      'px !important; gap: ' +
      GAP +
      'px !important; align-items: stretch !important; }\n' +
      '#root hui-horizontal-stack-card > * { flex: 1 1 0 !important; min-width: 0 !important; width: 50% !important; }\n',
  },
});

const salonSection = () => ({
  type: 'grid',
  column_span: 4,
  cards: [
    { type: 'divider' },
    {
      type: 'custom:mushroom-title-card',
      title: 'Salon',
      subtitle: 'Compact (haut-gauche) · Light Entity · Luma · Bubble',
    },
    salonSquare(),
  ],
});

function findSalonSectionIndex(sections) {
  return sections.findIndex(
    (sec) =>
      sec?.column_span === 4 &&
      Array.isArray(sec.cards) &&
      sec.cards.some((c) => c.type === 'custom:mushroom-title-card' && c.title === 'Salon'),
  );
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

for (const url of ['/local/compact-light-card.js', '/local/luma-control-card.js']) {
  const resources = await cmd('lovelace/resources');
  if (!resources.some((r) => r.url?.startsWith(url))) {
    try {
      await cmd('lovelace/resources/create', { res_type: 'module', url });
      console.log('Ressource ajoutée:', url);
    } catch (e) {
      console.warn(url, e.message);
    }
  }
}

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const viewIdx = views.findIndex((v) => v.path === 'lumieres');
if (viewIdx < 0) {
  console.error('Vue lumieres introuvable');
  process.exit(1);
}

const sections = views[viewIdx].sections || [];
const salonIdx = findSalonSectionIndex(sections);
if (salonIdx < 0) {
  console.error('Section Salon introuvable');
  process.exit(1);
}

sections[salonIdx] = salonSection();
views[viewIdx] = { ...views[viewIdx], sections };
cfg.views = views;

await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('Salon déployé :', FRAME_W + '×' + (CELL_PX * 2 + GAP), 'px, cases', CELL_PX + '×' + CELL_PX);
console.log('Corrections : sans mod-card ; Luma sans theme/show_header/layout ; Bubble normal ; Compact sans card_mod');
console.log('Autres lampes : inchangées');