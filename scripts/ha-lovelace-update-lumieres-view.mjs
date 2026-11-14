// Vue Lovelace lumieres : 4 colonnes régulières, ampoule héro + luminosité/durée (API).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const R = {
  salon: '#f59e0b',
  chambre: '#a855f7',
  dressing: '#3b82f6',
  sdb: '#06b6d4',
  wc: '#94a3b8',
  patio: '#22c55e',
  global: '#eab308',
};

const bulbIcon = (lightId) =>
  `{% if is_state('${lightId}', 'on') %}mdi:lightbulb{% else %}mdi:lightbulb-outline{% endif %}`;

const bulbIconColor = (lightId) =>
  `{% if is_state('${lightId}', 'on') %}amber{% else %}disabled{% endif %}`;

const bulbIconSmall = `--icon-size: 28px !important; --shape-size: 40px !important;`;
const bulbIconHero =
  `--icon-size: 68px !important; --shape-size: 100px !important;`;

const cardFrame = (accent) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 16px;\n` +
    `  border-left: 4px solid ${accent};\n` +
    `  box-shadow: none;\n` +
    `  margin: 0;\n` +
    `  overflow: hidden;\n` +
    `}\n`,
});

/** En-tête colonne — hauteur fixe. */
const colTitle = (title, subtitle, icon, accent) => ({
  type: 'custom:mushroom-template-card',
  primary: title,
  secondary: subtitle,
  icon,
  icon_color: 'white',
  layout: 'horizontal',
  card_mod: {
    style:
      `ha-card {\n` +
      `  min-height: 52px;\n` +
      `  background: ${accent};\n` +
      `  border-left: none;\n` +
      `}\n` +
      `mushroom-state-info {\n` +
      `  --primary-text-color: #fff;\n` +
      `  --secondary-text-color: rgba(255,255,255,0.9);\n` +
      `  --icon-color: white !important;\n` +
      `}\n` +
      `.primary { font-size: 1rem !important; font-weight: 700; }\n`,
  },
});

/** Carte principale : grande ampoule on/off, tap = toggle. */
const lampHero = (entity, label, accent) => ({
  type: 'custom:mushroom-template-card',
  entity,
  primary: label,
  secondary:
    "{% if is_state(entity, 'on') %}Allumé{% else %}Éteint{% endif %}",
  icon: bulbIcon(entity),
  icon_color: bulbIconColor(entity),
  layout: 'vertical',
  fill_container: true,
  tap_action: { action: 'toggle' },
  hold_action: { action: 'more-info' },
  card_mod: {
    style:
      cardFrame(accent).style +
      `ha-card {\n` +
      `  min-height: 176px !important;\n` +
      `  background: var(--card-background-color);\n` +
      `}\n` +
      `mushroom-shape-icon {\n` +
      `  ${bulbIconHero}\n` +
      `}\n` +
      `.primary { font-size: 1.22rem !important; font-weight: 700; }\n` +
      `.secondary { font-size: 1rem !important; }\n`,
  },
});

/** Luminosité — bandeau compact sous l’ampoule. */
const lampBrightness = (entity, accent) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name: 'Luminosité',
  icon: bulbIcon(entity),
  use_light_color: true,
  show_brightness_control: true,
  show_color_control: false,
  show_color_temp_control: false,
  collapsible_controls: false,
  layout: 'horizontal',
  fill_container: true,
  card_mod: {
    style:
      cardFrame(accent).style +
      `ha-card {\n` +
      `  min-height: 56px;\n` +
      `  max-height: 56px;\n` +
      `}\n` +
      `.primary, .card-header { display: none !important; }\n` +
      `mushroom-light-brightness-control { height: 28px !important; width: 100%; }\n`,
  },
});

/** Durée 7 j — une ligne. */
const lampDuration = (entity, accent) => ({
  type: 'custom:mushroom-template-card',
  entity,
  primary: '7 j',
  secondary: '{% set h = states(entity) | float(0) %}{{ h | round(1) }} h',
  icon: 'mdi:clock-outline',
  icon_color: accent,
  layout: 'horizontal',
  tap_action: { action: 'more-info' },
  card_mod: {
    style:
      cardFrame(accent).style +
      `ha-card { min-height: 42px; max-height: 42px; opacity: 0.92; }\n` +
      `.primary { font-size: 0.8rem !important; }\n` +
      `.secondary { font-size: 0.85rem !important; }\n`,
  },
});

/** Bloc uniforme : ampoule + luminosité + durée (optionnel). */
const lampStack = (entity, label, sensor, accent) => {
  const cards = [lampHero(entity, label, accent), lampBrightness(entity, accent)];
  if (sensor) cards.push(lampDuration(sensor, accent));
  return { type: 'vertical-stack', cards };
};

/** Scène — ampoule liée à la lampe de la pièce (même icône que carte grande). */
const sceneChip = (sceneEntity, label, lightEntity, accent) => ({
  type: 'custom:mushroom-template-card',
  entity: lightEntity,
  primary: label,
  icon: bulbIcon(lightEntity),
  icon_color: bulbIconColor(lightEntity),
  layout: 'vertical',
  fill_container: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneEntity },
  },
  card_mod: {
    style:
      `ha-card {\n` +
      `  min-height: 62px;\n` +
      `  max-height: 62px;\n` +
      `  border-radius: 12px;\n` +
      `  border-top: 3px solid ${accent};\n` +
      `  box-shadow: none;\n` +
      `}\n` +
      `.primary { font-size: 0.78rem !important; font-weight: 600; text-align: center; }\n` +
      `mushroom-shape-icon { ${bulbIconSmall} }\n`,
  },
});

const scenesRow = {
  type: 'grid',
  columns: 8,
  square: false,
  cards: [
    sceneChip('scene.mode_defaut_lampe_du_salon', 'Salon', 'light.salon_lumiere', R.salon),
    sceneChip('scene.mode_defaut_lampe_de_chevet', 'Chevet', 'light.chevet_lumiere', R.chambre),
    sceneChip('scene.mode_defaut_lampe_du_dressing', 'Dress.', 'light.dressing_lumiere', R.dressing),
    sceneChip(
      'scene.mode_defaut_lampe_de_salle_de_bain',
      'SDB',
      'light.salle_de_bain_lumiere_3',
      R.sdb,
    ),
    sceneChip('scene.mode_defaut_lampe_des_toilettes', 'WC', 'light.wc', R.wc),
    sceneChip('scene.patio_mode_veilleuse', 'Patio', 'light.patio_lumiere_2', R.patio),
    {
      type: 'custom:mushroom-template-card',
      entity: 'light.toutes_les_lumieres',
      primary: 'Tout',
      icon: bulbIcon('light.toutes_les_lumieres'),
      icon_color: bulbIconColor('light.toutes_les_lumieres'),
      layout: 'vertical',
      fill_container: true,
      tap_action: { action: 'toggle' },
      card_mod: {
        style:
          `ha-card { min-height: 62px; max-height: 62px; border-radius: 12px; border-top: 3px solid ${R.global}; box-shadow: none; }\n` +
          `.primary { font-size: 0.78rem !important; font-weight: 600; text-align: center; }\n` +
          `mushroom-shape-icon { ${bulbIconSmall} }\n`,
      },
    },
    {
      type: 'custom:mushroom-entity-card',
      entity: 'input_text.les_lumieres_de_l_appartement',
      name: 'Gestion',
      icon: 'mdi:tune',
      icon_color: 'grey',
      layout: 'vertical',
      fill_container: true,
      card_mod: {
        style: 'ha-card { min-height: 58px; max-height: 58px; border-radius: 12px; box-shadow: none; }\n',
      },
    },
  ],
};

/** Couleur patio — bouton aligné largeur colonne (pas mosaïque). */
const patioColorBtn = (sceneEntity, label, accent) => ({
  type: 'custom:mushroom-template-card',
  entity: 'light.patio_lumiere_2',
  primary: label,
  icon: bulbIcon('light.patio_lumiere_2'),
  icon_color: bulbIconColor('light.patio_lumiere_2'),
  layout: 'horizontal',
  fill_container: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneEntity },
  },
  card_mod: {
    style:
      `ha-card {\n` +
      `  min-height: 48px;\n` +
      `  max-height: 48px;\n` +
      `  border-radius: 10px;\n` +
      `  border-left: 4px solid ${accent};\n` +
      `  box-shadow: none;\n` +
      `}\n` +
      `.primary { font-size: 0.88rem !important; font-weight: 600; }\n` +
      `mushroom-shape-icon { ${bulbIconSmall} }\n`,
  },
});

const salonCol = [
  colTitle('Salon', 'Séjour', 'mdi:sofa', R.salon),
  lampStack('light.salon_lumiere', 'Lampe salon', null, R.salon),
];

const chambreCol = [
  colTitle('Chambre', 'Chevet & dressing', 'mdi:bed', R.chambre),
  lampStack('light.chevet_lumiere', 'Chevet', 'sensor.duree_allumage_chevet', R.chambre),
  lampStack('light.dressing_lumiere', 'Dressing', 'sensor.duree_allumage_dressing', R.dressing),
];

const sdbCol = [
  colTitle('Salle de bain & WC', 'Humide', 'mdi:shower', R.sdb),
  lampStack('light.salle_de_bain_lumiere_3', 'S. de bain', 'sensor.duree_allumage_salle_de_bain', R.sdb),
  lampStack('light.wc', 'Toilettes', 'sensor.duree_allumage_toilettes', R.wc),
];

const patioCol = [
  colTitle('Patio', 'Extérieur', 'mdi:outdoor-lamp', R.patio),
  lampStack('light.patio_lumiere_2', 'Lampe patio', 'sensor.duree_allumage_patio', R.patio),
  colTitle('Couleurs patio', 'Scènes', 'mdi:palette', R.patio),
  patioColorBtn('scene.patio_couleur_rouge', 'Rouge', '#ef4444'),
  patioColorBtn('scene.patio_couleur_verte_2', 'Vert', '#22c55e'),
  patioColorBtn('scene.patio_couleur_bleue_2', 'Bleu', '#3b82f6'),
  patioColorBtn('scene.patio_couleur_jaune', 'Jaune', '#eab308'),
  patioColorBtn('scene.patio_couleur_violette', 'Violet', '#a855f7'),
  patioColorBtn('scene.patio_couleur_blanche', 'Blanc', '#e2e8f0'),
];

const statsCompact = {
  type: 'custom:bar-card',
  name: 'Durées d’allumage (7 j)',
  unit_of_measurement: 'h',
  max: 100,
  min: 0,
  height: 22,
  decimal: 1,
  positions: { icon: 'off', name: 'inside', value: 'outside', indicator: 'off' },
  entities: [
    { entity: 'sensor.duree_allumage_chevet', name: 'Chevet' },
    { entity: 'sensor.duree_allumage_salle_de_bain', name: 'SDB' },
    { entity: 'sensor.duree_allumage_dressing', name: 'Dressing' },
    { entity: 'sensor.duree_allumage_toilettes', name: 'WC' },
    { entity: 'sensor.duree_allumage_patio', name: 'Patio' },
  ],
};

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    { type: 'grid', column_span: 4, cards: [scenesRow] },
    { type: 'grid', cards: salonCol },
    { type: 'grid', cards: chambreCol },
    { type: 'grid', cards: sdbCol },
    { type: 'grid', cards: patioCol },
    { type: 'grid', column_span: 4, cards: [statsCompact] },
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
  console.log('Vue lumieres — mise en page 4 colonnes régulières');
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();
console.log(`sections: ${LUMIERES_VIEW.sections.length} | max_columns: ${LUMIERES_VIEW.max_columns}`);