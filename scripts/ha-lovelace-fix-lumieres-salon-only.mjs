// Corrige uniquement la section Salon de la vue lumieres (4 styles dans un cadre carré).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const ENTITY = 'light.salon_lumiere';
const ICON = 'mdi:track-light';

/** Styles communs : chaque quart du carré 2×2, sans débordement */
const cellMod = (extra = '') => ({
  style:
    `ha-card { height: 100% !important; max-height: 100% !important; min-height: 0 !important; overflow: hidden !important; margin: 0 !important; box-sizing: border-box !important; contain: layout style paint !important; }\n` +
    `:host { height: 100% !important; min-height: 0 !important; display: block !important; overflow: hidden !important; }\n` +
    extra,
});

const salonFourStylesGrid = () => ({
  type: 'grid',
  columns: 2,
  square: true,
  cards: [
    {
      type: 'custom:compact-light-card',
      entity: ENTITY,
      name: 'Compact',
      icon: ICON,
      height: 56,
      font_size: 13,
      glow: true,
      icon_border: true,
      card_mod: cellMod('compact-light-card { --height: 56px; }\n'),
    },
    {
      type: 'custom:light-entity-card',
      entity: ENTITY,
      header: 'Light Entity',
      brightness: true,
      color_temp: true,
      color_wheel: false,
      full_width_sliders: true,
      show_slider_percent: true,
      card_mod: cellMod(
        'ha-card { overflow: auto !important; -webkit-overflow-scrolling: touch; }\n',
      ),
    },
    {
      type: 'custom:luma-control-card',
      title: 'Luma',
      theme_mode: 'auto',
      show_eyebrow: false,
      layout: 'one',
      lights: [{ entity: ENTITY, name: 'Salon', icon: ICON }],
      card_mod: cellMod(
        '.lc-shell { max-height: 100% !important; overflow: hidden !important; }\n',
      ),
    },
    {
      type: 'custom:bubble-card',
      card_type: 'button',
      button_type: 'slider',
      entity: ENTITY,
      name: 'Bubble',
      icon: ICON,
      card_layout: 'large',
      show_icon: true,
      force_icon: true,
      card_mod: cellMod(),
    },
  ],
  card_mod: {
    style:
      'ha-card {\n' +
      '  max-width: min(100%, 440px);\n' +
      '  margin-left: auto;\n' +
      '  margin-right: auto;\n' +
      '  aspect-ratio: 1 / 1;\n' +
      '  overflow: hidden !important;\n' +
      '  contain: strict;\n' +
      '  padding: 10px;\n' +
      '  box-sizing: border-box;\n' +
      '}\n' +
      '#root {\n' +
      '  height: 100% !important;\n' +
      '  min-height: 0 !important;\n' +
      '  max-height: 100% !important;\n' +
      '  overflow: hidden !important;\n' +
      '  grid-auto-rows: 1fr !important;\n' +
      '  align-content: stretch !important;\n' +
      '  gap: 10px !important;\n' +
      '}\n' +
      '#root > * {\n' +
      '  min-height: 0 !important;\n' +
      '  overflow: hidden !important;\n' +
      '  display: flex !important;\n' +
      '  flex-direction: column !important;\n' +
      '}\n',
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
      subtitle: 'Compact · Light Entity · Luma · Bubble (cadre carré test)',
    },
    salonFourStylesGrid(),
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

const beforeKeys = JSON.stringify(sections[salonIdx]).length;
sections[salonIdx] = salonSection();
views[viewIdx] = { ...view, sections };
cfg.views = views;

await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('lumieres : section Salon seule mise à jour (index', salonIdx + ')');
console.log('taille config Salon:', beforeKeys, '→', JSON.stringify(sections[salonIdx]).length);
console.log('Chevet / SDB / Patio / couleurs : inchangés');