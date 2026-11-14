// Vue Lovelace lumieres — modèle « Sections + Mushroom Chips + Light » (communauté HA).
// Réf. : blog HA Sections (2024), Mushroom light vertical, chips scènes (pattern type Londero / HA docs).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const MODEL =
  'Sections Lovelace (HA 2024) + rangée Mushroom Chips (scènes) + une Mushroom Light Card verticale par lampe';

const onBulbIcon = (id) =>
  `{% if is_state('${id}', 'on') %}mdi:lightbulb{% else %}mdi:lightbulb-outline{% endif %}`;

const onBulbColor = (id) =>
  `{% if is_state('${id}', 'on') %}amber{% else %}disabled{% endif %}`;

/** Titre de section (Mushroom title). */
const sectionTitle = (title, subtitle) => ({
  type: 'custom:mushroom-title-card',
  title,
  subtitle,
});

/** Lampe principale : icône ampoule selon état, contrôles intégrés, pas de card_mod extrême. */
const roomLight = (entity, name, { showColor = false } = {}) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name,
  icon: onBulbIcon(entity),
  use_light_color: true,
  show_brightness_control: true,
  show_color_control: showColor,
  show_color_temp_control: showColor,
  collapsible_controls: false,
  layout: 'vertical',
  fill_container: true,
  tap_action: { action: 'toggle' },
  card_mod: {
    style:
      `ha-card { min-height: 132px; }\n` +
      `mushroom-shape-icon { --icon-size: 64px !important; --shape-size: 88px !important; }\n` +
      `mushroom-light-brightness-control { margin-top: 8px; }\n`,
  },
});

/** Durée 7 j (sous la lampe, compact). */
const usageLine = (sensor, name) => ({
  type: 'custom:mushroom-template-card',
  entity: sensor,
  primary: name,
  secondary: '{% set h = states(entity) | float(0) %}{{ h | round(1) }} h sur 7 j',
  icon: 'mdi:chart-timeline-variant',
  layout: 'horizontal',
  tap_action: { action: 'more-info' },
});

/** Chip scène en haut. */
const sceneChip = (sceneId, label, lightId, icon) => ({
  type: 'template',
  icon,
  icon_color: onBulbColor(lightId),
  content: label,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
});

const scenesChips = {
  type: 'custom:mushroom-chips-card',
  alignment: 'center',
  chips: [
    sceneChip('scene.mode_defaut_lampe_du_salon', 'Salon', 'light.salon_lumiere', 'mdi:sofa'),
    sceneChip('scene.mode_defaut_lampe_de_chevet', 'Chevet', 'light.chevet_lumiere', 'mdi:bed'),
    sceneChip('scene.mode_defaut_lampe_du_dressing', 'Dressing', 'light.dressing_lumiere', 'mdi:hanger'),
    sceneChip(
      'scene.mode_defaut_lampe_de_salle_de_bain',
      'S. de bain',
      'light.salle_de_bain_lumiere_3',
      'mdi:shower',
    ),
    sceneChip('scene.mode_defaut_lampe_des_toilettes', 'WC', 'light.wc', 'mdi:toilet'),
    sceneChip('scene.patio_mode_veilleuse', 'Patio', 'light.patio_lumiere_2', 'mdi:outdoor-lamp'),
    {
      type: 'entity',
      entity: 'light.toutes_les_lumieres',
      icon: onBulbIcon('light.toutes_les_lumieres'),
      tap_action: { action: 'toggle' },
    },
    {
      type: 'entity',
      entity: 'input_text.les_lumieres_de_l_appartement',
      icon: 'mdi:tune',
    },
  ],
};

const patioColorChips = {
  type: 'custom:mushroom-chips-card',
  alignment: 'center',
  chips: [
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'red',
      content: 'Rouge',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_rouge' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'green',
      content: 'Vert',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_verte_2' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'blue',
      content: 'Bleu',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_bleue_2' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'yellow',
      content: 'Jaune',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_jaune' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'deep-purple',
      content: 'Violet',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_violette' },
      },
    },
    {
      type: 'template',
      icon: 'mdi:lightbulb',
      icon_color: 'grey',
      content: 'Blanc',
      tap_action: {
        action: 'call-service',
        service: 'scene.turn_on',
        target: { entity_id: 'scene.patio_couleur_blanche' },
      },
    },
  ],
};

const statsBar = {
  type: 'custom:bar-card',
  name: 'Temps d’allumage (7 jours)',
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

const salonSection = [
  sectionTitle('Salon', 'Séjour'),
  roomLight('light.salon_lumiere', 'Lampe salon'),
];

const chambreSection = [
  sectionTitle('Chambre', 'Chevet et dressing'),
  roomLight('light.chevet_lumiere', 'Chevet'),
  usageLine('sensor.duree_allumage_chevet', 'Chevet'),
  roomLight('light.dressing_lumiere', 'Dressing'),
  usageLine('sensor.duree_allumage_dressing', 'Dressing'),
];

const sdbSection = [
  sectionTitle('Salle de bain & WC', 'Humide'),
  roomLight('light.salle_de_bain_lumiere_3', 'Salle de bain'),
  usageLine('sensor.duree_allumage_salle_de_bain', 'S. de bain'),
  roomLight('light.wc', 'Toilettes'),
  usageLine('sensor.duree_allumage_toilettes', 'WC'),
];

const patioSection = [
  sectionTitle('Patio', 'Extérieur'),
  roomLight('light.patio_lumiere_2', 'Lampe patio', { showColor: true }),
  usageLine('sensor.duree_allumage_patio', 'Patio'),
  sectionTitle('Couleurs patio', 'Une touche'),
  patioColorChips,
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
    { type: 'grid', cards: salonSection },
    { type: 'grid', cards: chambreSection },
    { type: 'grid', cards: sdbSection },
    { type: 'grid', cards: patioSection },
    { type: 'grid', column_span: 4, cards: [statsBar] },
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
if (idx < 0) {
  views.push(LUMIERES_VIEW);
  console.log('Vue lumieres créée');
} else {
  views[idx] = LUMIERES_VIEW;
  console.log('Vue lumieres réécrite:', MODEL);
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();
console.log(MODEL);
console.log(`sections: ${LUMIERES_VIEW.sections.length} | colonnes: ${LUMIERES_VIEW.max_columns}`);