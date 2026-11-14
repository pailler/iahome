// Vue lumieres : Bubble (+ couleurs patio), Mushroom, Light Entity — lampes seulement hors Bubble.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const THIRD_STYLE = (process.env.LUMIERES_THIRD_STYLE || 'light-entity').toLowerCase();
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const LIGHTS = [
  ['light.salon_lumiere', 'Salon', 'mdi:track-light'],
  ['light.chevet_lumiere', 'Chevet', 'mdi:floor-lamp'],
  ['light.dressing_lumiere', 'Dressing', 'mdi:light-flood-down'],
  ['light.salle_de_bain_lumiere_3', 'Salle de bain', 'mdi:ceiling-light'],
  ['light.wc', 'WC', 'mdi:toilet'],
  ['light.patio_lumiere_2', 'Patio', 'mdi:bulkhead-light'],
];

const PATIO_COLORS = [
  ['scene.patio_couleur_rouge', 'Rouge', 'mdi:palette'],
  ['scene.patio_couleur_verte_2', 'Vert', 'mdi:palette'],
  ['scene.patio_couleur_bleue_2', 'Bleu', 'mdi:palette'],
  ['scene.patio_couleur_jaune', 'Jaune', 'mdi:palette'],
  ['scene.patio_couleur_violette', 'Violet', 'mdi:palette'],
  ['scene.patio_couleur_blanche', 'Blanc', 'mdi:palette'],
];

const bubbleLight = (entity, name, icon) => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'slider',
  entity,
  name,
  icon,
  card_layout: 'normal',
  show_icon: true,
});

const bubbleScene = (sceneId, name, icon) => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'name',
  entity: sceneId,
  name,
  icon,
  card_layout: 'normal',
  show_icon: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
});

const mushroomLight = (entity, name, icon) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name,
  icon,
  layout: 'horizontal',
  fill_container: false,
  use_light_color: true,
  show_brightness_control: true,
});

const lightEntityLight = (entity, name) => ({
  type: 'custom:light-entity-card',
  entity,
  header: name,
  shorten_cards: true,
  hide_header: false,
  brightness: true,
  color_temp: false,
  color_wheel: false,
  color_picker: false,
  full_width_sliders: true,
  show_slider_percent: true,
});

const lightEntityGrid = (cards) => ({
  type: 'grid',
  columns: 2,
  square: false,
  cards,
  card_mod: {
    style:
      'ha-card { overflow: visible !important; margin-bottom: 8px !important; }\n' +
      '#root { --mdc-layout-grid-gutter: 12px; align-items: start !important; }\n' +
      '#root > * { overflow: visible !important; min-height: 0 !important; }\n',
  },
});

const compactLight = (entity, name, icon) => ({
  type: 'custom:compact-light-card',
  entity,
  name,
  icon,
  height: 72,
  font_size: 15,
  glow: true,
});

function lightCard(style, entity, name, icon) {
  if (style === 'mushroom') return mushroomLight(entity, name, icon);
  if (style === 'light-entity') return lightEntityLight(entity, name);
  if (style === 'compact') return compactLight(entity, name, icon);
  return bubbleLight(entity, name, icon);
}

const lightGrid = (cards) => ({
  type: 'grid',
  columns: 3,
  square: false,
  cards,
});

const lightsSection = (title, subtitle, cards) => ({
  type: 'grid',
  column_span: 4,
  cards: [
    {
      type: 'custom:mushroom-title-card',
      title,
      subtitle,
    },
    lightGrid(cards),
  ],
});

const separatorSection = (title, subtitle) => ({
  type: 'grid',
  column_span: 4,
  cards: [
    { type: 'divider' },
    {
      type: 'custom:mushroom-title-card',
      title,
      subtitle,
    },
  ],
});

const bubbleLightCards = LIGHTS.map(([e, n, i]) => lightCard('bubble', e, n, i));
const bubbleColorCards = PATIO_COLORS.map(([e, n, i]) => bubbleScene(e, n, i));
const mushroomLightCards = LIGHTS.map(([e, n, i]) => lightCard('mushroom', e, n, i));

const thirdLabel =
  THIRD_STYLE === 'light-entity'
    ? 'Light Entity Card'
    : THIRD_STYLE === 'compact'
      ? 'Compact Light Card'
      : THIRD_STYLE;

const thirdLightCards = LIGHTS.map(([e, n, i]) => lightCard(THIRD_STYLE, e, n, i));

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    lightsSection('Lumières', 'Bubble Card — pièces', bubbleLightCards),
    {
      type: 'grid',
      column_span: 4,
      cards: [
        { type: 'divider' },
        {
          type: 'custom:mushroom-title-card',
          title: 'Patio · thèmes couleurs',
          subtitle: 'Bubble Card — scènes (uniquement ici)',
        },
        lightGrid(bubbleColorCards),
      ],
    },
    separatorSection('Deuxième style — Mushroom', 'Mushroom Light — pièces (sans couleurs patio)'),
    lightsSection('Lumières (Mushroom)', 'Mushroom Light', mushroomLightCards),
    separatorSection(
      `Troisième style — ${THIRD_STYLE === 'light-entity' ? 'Light Entity' : THIRD_STYLE === 'compact' ? 'Compact Light' : THIRD_STYLE}`,
      `${thirdLabel} — pièces uniquement`,
    ),
    {
      type: 'grid',
      column_span: 4,
      cards: [
        {
          type: 'custom:mushroom-title-card',
          title: `Lumières (${THIRD_STYLE === 'light-entity' ? 'Light Entity' : THIRD_STYLE === 'compact' ? 'Compact' : THIRD_STYLE})`,
          subtitle: `${thirdLabel} — 6 pièces, 2 colonnes`,
        },
        THIRD_STYLE === 'light-entity' ? lightEntityGrid(thirdLightCards) : lightGrid(thirdLightCards),
      ],
    },
  ],
};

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
const idx = views.findIndex((v) => v.path === 'lumieres');
if (idx < 0) views.push(LUMIERES_VIEW);
else views[idx] = LUMIERES_VIEW;
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('lumieres : Bubble (+ couleurs patio), Mushroom,', THIRD_STYLE);
console.log('sections:', LUMIERES_VIEW.sections.length);
console.log('3e style compact : $env:LUMIERES_THIRD_STYLE="compact"; node scripts/ha-lovelace-lumieres-unified.mjs');