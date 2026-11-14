// Vue lumieres — 4 colonnes, une carte custom différente par lampe (vraies entités).
// Cartes : compact-light-card, light-entity-card, luma-control-card, bubble-card (déjà ou via /local).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

/** Répartition demandée par Régis (référence modèle multi-cartes). */
const LAMP_CARD_MAP = {
  salon: 'compact-light-card',
  chevet: 'light-entity-card',
  dressing: 'luma-control-card',
  salle_de_bain: 'bubble-card (slider iOS)',
  wc: 'compact-light-card',
  patio: 'light-entity-card',
  couleurs_patio: 'bubble-card (boutons nom)',
};

const sectionTitle = (title, subtitle) => ({
  type: 'custom:mushroom-title-card',
  title,
  subtitle,
});

const compactLight = (entity, name, icon, height = 92) => ({
  type: 'custom:compact-light-card',
  entity,
  name,
  icon,
  height,
  font_size: 17,
  glow: true,
  icon_border: true,
  show_color_temp_button: false,
  show_rgb_button: false,
});

const lightEntity = (entity, header) => ({
  type: 'custom:light-entity-card',
  entity,
  header,
  brightness: true,
  color_temp: true,
  color_wheel: true,
  consolidate_entities: true,
  full_width_sliders: true,
  show_slider_percent: true,
  child_card: false,
});

const lumaSingle = (entity, name, icon, title) => ({
  type: 'custom:luma-control-card',
  title,
  lights: [{ entity, name, icon }],
  show_header: true,
  theme: 'automatic',
});

const bubbleSlider = (entity, name, icon) => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'slider',
  entity,
  name,
  icon,
  card_layout: 'large',
  show_icon: true,
  force_icon: true,
  light_slider_type: 'brightness',
});

const patioColorBubble = (sceneId, label) => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'name',
  name: label,
  icon: 'mdi:lightbulb',
  card_layout: 'large',
  show_icon: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
});

const usageLine = (sensor, label) => ({
  type: 'custom:mushroom-template-card',
  entity: sensor,
  primary: label,
  secondary: '{% set h = states(entity) | float(0) %}{{ h | round(1) }} h (7 j)',
  icon: 'mdi:clock-outline',
  layout: 'horizontal',
  tap_action: { action: 'more-info' },
});

const scenesChips = {
  type: 'custom:mushroom-chips-card',
  alignment: 'center',
  chips: [
    {
      type: 'template',
      icon: 'mdi:sofa',
      content: 'Salon',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.mode_defaut_lampe_du_salon' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:bed',
      content: 'Chevet',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.mode_defaut_lampe_de_chevet' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:hanger',
      content: 'Dressing',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.mode_defaut_lampe_du_dressing' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:shower',
      content: 'SDB',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.mode_defaut_lampe_de_salle_de_bain' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:toilet',
      content: 'WC',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.mode_defaut_lampe_des_toilettes' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:outdoor-lamp',
      content: 'Patio',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_mode_veilleuse' },
      },
    },
    { type: 'entity', entity: 'light.toutes_les_lumieres' },
    { type: 'entity', entity: 'input_text.les_lumieres_de_l_appartement', icon: 'mdi:tune' },
  ],
};

const statsBar = {
  type: 'custom:bar-card',
  name: 'Durées d’allumage (7 j)',
  unit_of_measurement: 'h',
  max: 100,
  min: 0,
  height: 24,
  decimal: 1,
  entities: [
    { entity: 'sensor.duree_allumage_chevet', name: 'Chevet' },
    { entity: 'sensor.duree_allumage_salle_de_bain', name: 'SDB' },
    { entity: 'sensor.duree_allumage_dressing', name: 'Dressing' },
    { entity: 'sensor.duree_allumage_toilettes', name: 'WC' },
    { entity: 'sensor.duree_allumage_patio', name: 'Patio' },
  ],
};

const salonCol = [
  sectionTitle('Salon', `Carte : ${LAMP_CARD_MAP.salon}`),
  compactLight('light.salon_lumiere', 'Salon', 'mdi:track-light', 96),
];

const chambreCol = [
  sectionTitle('Chambre', 'Chevet & dressing — cartes différentes'),
  lightEntity('light.chevet_lumiere', 'Chevet'),
  usageLine('sensor.duree_allumage_chevet', 'Chevet'),
  lumaSingle('light.dressing_lumiere', 'Dressing', 'mdi:hanger', 'Dressing (Luma)'),
  usageLine('sensor.duree_allumage_dressing', 'Dressing'),
];

const sdbCol = [
  sectionTitle('Salle de bain & WC', 'Bubble slider + Compact'),
  bubbleSlider('light.salle_de_bain_lumiere_3', 'Salle de bain', 'mdi:ceiling-light'),
  usageLine('sensor.duree_allumage_salle_de_bain', 'S. de bain'),
  compactLight('light.wc', 'Toilettes', 'mdi:toilet', 88),
  usageLine('sensor.duree_allumage_toilettes', 'WC'),
];

const patioColorsGrid = {
  type: 'grid',
  columns: 2,
  square: false,
  cards: [
    patioColorBubble('scene.patio_couleur_rouge', 'Rouge'),
    patioColorBubble('scene.patio_couleur_verte_2', 'Vert'),
    patioColorBubble('scene.patio_couleur_bleue_2', 'Bleu'),
    patioColorBubble('scene.patio_couleur_jaune', 'Jaune'),
    patioColorBubble('scene.patio_couleur_violette', 'Violet'),
    patioColorBubble('scene.patio_couleur_blanche', 'Blanc'),
  ],
};

const patioCol = [
  sectionTitle('Patio', `Lampe : ${LAMP_CARD_MAP.patio} — couleurs : ${LAMP_CARD_MAP.couleurs_patio}`),
  lightEntity('light.patio_lumiere_2', 'Patio'),
  usageLine('sensor.duree_allumage_patio', 'Patio'),
  sectionTitle('Couleurs patio', 'Bubble Card'),
  patioColorsGrid,
];

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    { type: 'grid', column_span: 4, cards: [scenesChips] },
    { type: 'grid', cards: salonCol },
    { type: 'grid', cards: chambreCol },
    { type: 'grid', cards: sdbCol },
    { type: 'grid', cards: patioCol },
    { type: 'grid', column_span: 4, cards: [statsBar] },
  ],
};

async function ensureResources(cmd) {
  const resources = await cmd('lovelace/resources');
  const need = [
    '/local/compact-light-card.js',
    '/local/luma-control-card.js',
  ];
  for (const url of need) {
    if (resources.some((r) => r.url?.startsWith(url))) continue;
    try {
      await cmd('lovelace/resources/create', { res_type: 'module', url });
      console.log('Ressource ajoutée:', url);
    } catch (e) {
      console.warn('Ressource', url, e.message);
    }
  }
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

await ensureResources(cmd);

const url_path = 'lovelace';
let cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'lumieres');
if (idx < 0) {
  views.push(LUMIERES_VIEW);
} else {
  views[idx] = LUMIERES_VIEW;
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('Vue lumieres — cartes par lampe:');
for (const [k, v] of Object.entries(LAMP_CARD_MAP)) console.log(`  ${k}: ${v}`);