// Vue lumieres : bloc Bubble (haut) + 2e style (bas). Sans stats.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const ALT_STYLE = (process.env.LUMIERES_ALT_STYLE || 'mushroom').toLowerCase();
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

const mushroomScene = (sceneId, name, icon) => ({
  type: 'custom:mushroom-template-card',
  entity: sceneId,
  primary: name,
  icon,
  icon_color: 'var(--primary-color)',
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
  layout: 'horizontal',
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

const compactScene = (sceneId, name, icon) => ({
  type: 'button',
  entity: sceneId,
  name,
  icon,
  show_name: true,
  show_icon: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
});

const STYLE_LABELS = {
  bubble: 'Bubble Card',
  mushroom: 'Mushroom Light (couleurs : Mushroom Template)',
  compact: 'Compact Light (couleurs : bouton scène)',
};

function cardFor(style, entity, name, icon, kind) {
  if (style === 'mushroom') {
    return kind === 'scene' ? mushroomScene(entity, name, icon) : mushroomLight(entity, name, icon);
  }
  if (style === 'compact') {
    return kind === 'scene' ? compactScene(entity, name, icon) : compactLight(entity, name, icon);
  }
  return kind === 'scene' ? bubbleScene(entity, name, icon) : bubbleLight(entity, name, icon);
}

function cardsForStyle(style) {
  const lightCards = LIGHTS.map(([entity, name, icon]) => cardFor(style, entity, name, icon, 'light'));
  const colorCards = PATIO_COLORS.map(([entity, name, icon]) => cardFor(style, entity, name, icon, 'scene'));
  return { lightCards, colorCards };
}

function styleBlock(style, lightsTitle, colorsSubtitle) {
  const { lightCards, colorCards } = cardsForStyle(style);
  const label = STYLE_LABELS[style] || style;
  return [
    {
      type: 'grid',
      column_span: 4,
      cards: [
        {
          type: 'custom:mushroom-title-card',
          title: lightsTitle,
          subtitle: `${label} — pièces`,
        },
        { type: 'grid', columns: 3, square: false, cards: lightCards },
      ],
    },
    {
      type: 'grid',
      column_span: 4,
      cards: [
        { type: 'divider' },
        {
          type: 'custom:mushroom-title-card',
          title: 'Patio · thèmes couleurs',
          subtitle: colorsSubtitle || `${label} — scènes`,
        },
        { type: 'grid', columns: 3, square: false, cards: colorCards },
      ],
    },
  ];
}

const altLabel = STYLE_LABELS[ALT_STYLE] || ALT_STYLE;

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    ...styleBlock('bubble', 'Lumières', 'Bubble Card — scènes'),
    {
      type: 'grid',
      column_span: 4,
      cards: [
        { type: 'divider' },
        {
          type: 'custom:mushroom-title-card',
          title: `Deuxième style — ${ALT_STYLE === 'mushroom' ? 'Mushroom' : ALT_STYLE === 'compact' ? 'Compact Light' : ALT_STYLE}`,
          subtitle: altLabel,
        },
      ],
    },
  ],
};

const altSections = styleBlock(
  ALT_STYLE,
  `Lumières (${ALT_STYLE === 'mushroom' ? 'Mushroom' : ALT_STYLE === 'compact' ? 'Compact' : ALT_STYLE})`,
  `${altLabel} — scènes`,
);
LUMIERES_VIEW.sections.push(...altSections);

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

console.log('lumieres : Bubble (haut) +', ALT_STYLE, '(bas)');
console.log('sections:', LUMIERES_VIEW.sections.length);
console.log('Compact : $env:LUMIERES_ALT_STYLE="compact"; node scripts/ha-lovelace-lumieres-unified.mjs');