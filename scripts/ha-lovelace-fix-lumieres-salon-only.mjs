// Salon seul : cadre carré 2×2 (4 styles visibles, sans erreur de config).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const ENTITY = 'light.salon_lumiere';
const ICON = 'mdi:track-light';
const FRAME_PX = 460;
const GAP_PX = 10;

const compactCard = () => ({
  type: 'custom:compact-light-card',
  entity: ENTITY,
  name: 'Compact',
  icon: ICON,
  height: 70,
  font_size: 14,
  glow: true,
  icon_border: true,
});

const lightEntityCard = () => ({
  type: 'custom:light-entity-card',
  entity: ENTITY,
  header: 'Light Entity',
  hide_header: false,
  shorten_cards: true,
  consolidate_entities: true,
  child_card: false,
  brightness: true,
  color_temp: true,
  color_wheel: false,
  full_width_sliders: true,
  show_slider_percent: true,
});

const lumaCard = () => ({
  type: 'custom:luma-control-card',
  title: 'Luma',
  theme_mode: 'auto',
  show_eyebrow: false,
  show_title: true,
  show_automation: false,
  ambient_glow: false,
  layout: 'one',
  lights: [{ entity: ENTITY, name: 'Salon', icon: ICON }],
});

const bubbleCard = () => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'slider',
  entity: ENTITY,
  name: 'Bubble',
  icon: ICON,
  slider_live_update: true,
  show_state: false,
  show_attribute: false,
  show_last_changed: false,
  tap_action: { action: 'toggle' },
});

/** Une case du carré : mod-card (pas de card_mod sur la carte custom interne). */
const quadrant = (inner) => ({
  type: 'custom:mod-card',
  card: inner,
  card_mod: {
    style:
      ':host { flex: 1 1 0 !important; min-width: 0 !important; min-height: 0 !important; display: block !important; height: 100% !important; }\n' +
      'ha-card { height: 100% !important; margin: 0 !important; overflow: auto !important; box-sizing: border-box !important; }\n',
  },
});

const salonSquareFrame = () => ({
  type: 'custom:mod-card',
  card: {
    type: 'vertical-stack',
    cards: [
      {
        type: 'horizontal-stack',
        cards: [quadrant(compactCard()), quadrant(lightEntityCard())],
      },
      {
        type: 'horizontal-stack',
        cards: [quadrant(lumaCard()), quadrant(bubbleCard())],
      },
    ],
  },
  card_mod: {
    style:
      `:host { display: block !important; width: min(100%, ${FRAME_PX}px) !important; margin: 0 auto 16px !important; }\n` +
      `ha-card {\n` +
      `  width: min(100%, ${FRAME_PX}px) !important;\n` +
      `  height: min(100vw, ${FRAME_PX}px) !important;\n` +
      `  max-height: ${FRAME_PX}px !important;\n` +
      `  margin: 0 auto !important;\n` +
      `  padding: ${GAP_PX}px !important;\n` +
      `  box-sizing: border-box !important;\n` +
      `  overflow: hidden !important;\n` +
      `  border: 2px solid var(--divider-color) !important;\n` +
      `  border-radius: 16px !important;\n` +
      `}\n` +
      '#root { height: 100% !important; min-height: 0 !important; box-sizing: border-box !important; }\n' +
      '#root hui-vertical-stack-card { height: 100% !important; display: flex !important; flex-direction: column !important; gap: ' +
      GAP_PX +
      'px !important; }\n' +
      '#root hui-vertical-stack-card > * { flex: 1 1 50% !important; min-height: 0 !important; display: flex !important; }\n' +
      '#root hui-horizontal-stack-card { height: 100% !important; width: 100% !important; display: flex !important; gap: ' +
      GAP_PX +
      'px !important; }\n' +
      '#root hui-horizontal-stack-card > * { flex: 1 1 50% !important; min-width: 0 !important; min-height: 0 !important; }\n' +
      'compact-light-card { width: 100% !important; }\n',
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
      subtitle: 'Compact · Light Entity · Luma · Bubble',
    },
    salonSquareFrame(),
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

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const viewIdx = views.findIndex((v) => v.path === 'lumieres');
if (viewIdx < 0) {
  console.error('Vue lumieres introuvable');
  process.exit(1);
}

const view = views[viewIdx];
const sections = view.sections || [];
const salonIdx = findSalonSectionIndex(sections);
if (salonIdx < 0) {
  console.error('Section Salon introuvable');
  process.exit(1);
}

sections[salonIdx] = salonSection();
views[viewIdx] = { ...view, sections };
cfg.views = views;

await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('Salon : cadre carré', FRAME_PX + 'px, 2×2 vertical/horizontal-stack + mod-card');
console.log('Section index:', salonIdx, '— autres lampes inchangées');