// Vue Lovelace lumieres : 4 colonnes fixes (Salon | Chambre | SDB+WC | Patio), API storage.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const R = {
  salon: ['#f59e0b', '#d97706'],
  chambre: ['#a855f7', '#7e22ce'],
  dressing: ['#3b82f6', '#1d4ed8'],
  sdb: ['#06b6d4', '#0891b2'],
  wc: ['#64748b', '#475569'],
  patio: ['#22c55e', '#15803d'],
  global: ['#eab308', '#ca8a04'],
  stats: ['#6366f1', '#4f46e5'],
};

const cardTint = (accent, accent2) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 18px;\n` +
    `  border-left: 6px solid ${accent};\n` +
    `  background: linear-gradient(145deg, ${accent}22 0%, ${accent2 || accent}10 40%, var(--card-background-color) 100%);\n` +
    `  box-shadow: 0 4px 16px ${accent}22;\n` +
    `}\n`,
});

const roomBanner = (primary, secondary, icon, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary,
  secondary,
  icon,
  icon_color: 'white',
  layout: 'horizontal',
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 16px;\n` +
      `  background: linear-gradient(135deg, ${accent} 0%, ${accent2} 100%);\n` +
      `  min-height: 56px;\n` +
      `}\n` +
      `mushroom-state-info {\n` +
      `  --icon-color: white !important;\n` +
      `  --primary-text-color: white;\n` +
      `  --secondary-text-color: rgba(255,255,255,0.9);\n` +
      `}\n` +
      `.primary { font-weight: 700; font-size: 1.05rem !important; }\n`,
  },
});

/** Carte lumière grand format : état, luminosité et couleur toujours visibles. */
const mushLightLarge = (entity, name, icon, accent, accent2) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name,
  icon,
  use_light_color: true,
  show_brightness_control: true,
  show_color_control: true,
  show_color_temp_control: true,
  collapsible_controls: false,
  layout: 'vertical',
  fill_container: true,
  card_mod: {
    style:
      cardTint(accent, accent2).style +
      `ha-card { min-height: 172px; padding: 12px 14px !important; }\n` +
      `mushroom-shape-icon { --icon-size: 42px !important; --shape-size: 56px !important; }\n` +
      `mushroom-light-brightness-control { height: 44px !important; margin-top: 8px; }\n` +
      `mushroom-light-color-control { min-height: 36px !important; }\n` +
      `.primary { font-size: 1.28rem !important; font-weight: 700; }\n` +
      `.secondary { font-size: 1rem !important; }\n`,
  },
});

/** Scène rapide (ligne du haut) — format moyen. */
const mushScene = (entity, label, icon, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary: label,
  icon,
  icon_color: accent,
  layout: 'vertical',
  fill_container: true,
  tap_action: { action: 'call-service', service: 'scene.turn_on', target: { entity_id: entity } },
  card_mod: {
    style: cardTint(accent, accent2).style + `ha-card { min-height: 72px; }\n.primary { font-size: 0.95rem !important; }\n`,
  },
});

/** Scène patio couleur — bouton grand format (pas d’entité light). */
const mushSceneLarge = (entity, label, icon, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary: label,
  secondary: 'Couleur patio',
  icon,
  icon_color: accent,
  layout: 'vertical',
  fill_container: true,
  tap_action: { action: 'call-service', service: 'scene.turn_on', target: { entity_id: entity } },
  card_mod: {
    style:
      cardTint(accent, accent2).style +
      `ha-card { min-height: 96px; }\n` +
      `mushroom-shape-icon { --icon-size: 36px !important; --shape-size: 48px !important; }\n` +
      `.primary { font-size: 1.1rem !important; font-weight: 700; }\n`,
  },
});

const mushEntity = (entity, name, icon, iconColor, accent, accent2) => ({
  type: 'custom:mushroom-entity-card',
  entity,
  name,
  icon,
  icon_color: iconColor,
  layout: 'horizontal',
  fill_container: true,
  tap_action: { action: 'toggle' },
  card_mod: cardTint(accent, accent2),
});

const durationLine = (entity, label, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  entity,
  primary: label,
  secondary: '{% set h = states(entity) | float(0) %}{{ h | round(1) }} h · 7 j',
  icon: 'mdi:clock-outline',
  icon_color: accent,
  layout: 'horizontal',
  tap_action: { action: 'more-info' },
  card_mod: {
    style: cardTint(accent, accent2).style + `ha-card { min-height: 44px; opacity: 0.95; }\n.secondary { font-size: 0.85rem !important; }\n`,
  },
});

/** Scènes rapides — 2 lignes × 4, sans nested column_span. */
const scenesRow = () => ({
  type: 'grid',
  columns: 4,
  square: false,
  cards: [
    mushScene('scene.mode_defaut_lampe_du_salon', 'Salon', 'mdi:sofa', R.salon[0], R.salon[1]),
    mushScene('scene.mode_defaut_lampe_de_chevet', 'Chevet', 'mdi:bed', R.chambre[0], R.chambre[1]),
    mushScene('scene.mode_defaut_lampe_du_dressing', 'Dressing', 'mdi:hanger', R.dressing[0], R.dressing[1]),
    mushScene('scene.mode_defaut_lampe_de_salle_de_bain', 'S. de bain', 'mdi:shower', R.sdb[0], R.sdb[1]),
    mushScene('scene.mode_defaut_lampe_des_toilettes', 'WC', 'mdi:toilet', R.wc[0], R.wc[1]),
    mushScene('scene.patio_mode_veilleuse', 'Patio', 'mdi:lightbulb-night', R.patio[0], R.patio[1]),
    mushEntity('light.toutes_les_lumieres', 'Tout', 'mdi:home-lightning-bolt', 'amber', R.global[0], R.global[1]),
    mushEntity('input_text.les_lumieres_de_l_appartement', 'Gestion', 'mdi:tune', 'grey', R.stats[0], R.stats[1]),
  ],
});

const salonSectionCards = [
  roomBanner('Salon', 'Séjour', 'mdi:sofa', R.salon[0], R.salon[1]),
  mushLightLarge('light.salon_lumiere', 'Lampe salon', 'mdi:track-light', R.salon[0], R.salon[1]),
];

const chambreSectionCards = [
  roomBanner('Chambre', 'Chevet & dressing', 'mdi:bed', R.chambre[0], R.chambre[1]),
  mushLightLarge('light.chevet_lumiere', 'Chevet', 'mdi:floor-lamp', R.chambre[0], R.chambre[1]),
  mushLightLarge('light.dressing_lumiere', 'Dressing', 'mdi:light-flood-down', R.dressing[0], R.dressing[1]),
  durationLine('sensor.duree_allumage_chevet', 'Chevet', R.chambre[0], R.chambre[1]),
  durationLine('sensor.duree_allumage_dressing', 'Dressing', R.dressing[0], R.dressing[1]),
];

const sdbWcSectionCards = [
  roomBanner('Salle de bain & WC', 'Humide', 'mdi:shower', R.sdb[0], R.sdb[1]),
  mushLightLarge('light.salle_de_bain_lumiere_3', 'Salle de bain', 'mdi:ceiling-light', R.sdb[0], R.sdb[1]),
  mushLightLarge('light.wc', 'Toilettes', 'mdi:toilet', R.wc[0], R.wc[1]),
  durationLine('sensor.duree_allumage_salle_de_bain', 'S. de bain', R.sdb[0], R.sdb[1]),
  durationLine('sensor.duree_allumage_toilettes', 'WC', R.wc[0], R.wc[1]),
];

const patioSectionCards = [
  roomBanner('Patio', 'Extérieur', 'mdi:outdoor-lamp', R.patio[0], R.patio[1]),
  mushLightLarge('light.patio_lumiere_2', 'Lampe patio', 'mdi:bulkhead-light', R.patio[0], R.patio[1]),
  durationLine('sensor.duree_allumage_patio', 'Patio', R.patio[0], R.patio[1]),
  {
    type: 'grid',
    columns: 2,
    square: false,
    cards: [
      mushSceneLarge('scene.patio_couleur_rouge', 'Rouge', 'mdi:lightbulb', '#ef4444', '#b91c1c'),
      mushSceneLarge('scene.patio_couleur_verte_2', 'Vert', 'mdi:lightbulb', '#22c55e', '#15803d'),
      mushSceneLarge('scene.patio_couleur_bleue_2', 'Bleu', 'mdi:lightbulb', '#3b82f6', '#1d4ed8'),
      mushSceneLarge('scene.patio_couleur_jaune', 'Jaune', 'mdi:lightbulb', '#eab308', '#ca8a04'),
      mushSceneLarge('scene.patio_couleur_violette', 'Violet', 'mdi:lightbulb', '#a855f7', '#7e22ce'),
      mushSceneLarge('scene.patio_couleur_blanche', 'Blanc', 'mdi:lightbulb', '#f8fafc', '#cbd5e1'),
    ],
    card_mod: { style: 'ha-card { background: transparent; box-shadow: none; }\n' },
  },
];

const statsRow = {
  type: 'grid',
  columns: 2,
  square: false,
  cards: [
    {
      type: 'custom:apexcharts-card',
      header: { title: 'Répartition allumage (7 j)', show: true },
      chart_type: 'pie',
      update_interval: '1h',
      series: [
        { entity: 'sensor.duree_allumage_salle_de_bain', name: 'SDB' },
        { entity: 'sensor.duree_allumage_toilettes', name: 'WC' },
        { entity: 'sensor.duree_allumage_patio', name: 'Patio' },
        { entity: 'sensor.duree_allumage_dressing', name: 'Dressing' },
        { entity: 'sensor.duree_allumage_chevet', name: 'Chevet' },
      ],
      card_mod: cardTint(R.stats[0], R.stats[1]),
    },
    {
      type: 'custom:bar-card',
      name: 'Heures d’allumage (7 j)',
      unit_of_measurement: 'h',
      max: 100,
      min: 0,
      height: 24,
      decimal: 1,
      positions: { icon: 'off', name: 'inside', value: 'outside', indicator: 'off' },
      entities: [
        { entity: 'sensor.duree_allumage_chevet', name: 'Chevet' },
        { entity: 'sensor.duree_allumage_salle_de_bain', name: 'SDB' },
        { entity: 'sensor.duree_allumage_dressing', name: 'Dressing' },
        { entity: 'sensor.duree_allumage_toilettes', name: 'WC' },
        { entity: 'sensor.duree_allumage_patio', name: 'Patio' },
      ],
      card_mod: cardTint(R.stats[0], R.stats[1]),
    },
  ],
};

const automationsList = {
  type: 'entities',
  title: 'Automatisations lumières',
  show_header_toggle: false,
  entities: [
    'automation.passer_la_lampe_du_patio_en_mode_police_quand_la_camera_detecte_un_mouvement',
    'automation.allumer_la_lumiere_de_la_salle_de_bain_quand_un_mouvement_est_detecte_2',
    'automation.eteindre_l_ampoule_de_la_salle_de_bain_apres_1_minute',
    'automation.allumer_eteindre_la_lampe_de_chevet_quand_un_mouvement_est_detecte',
    'automation.eteindre_le_patio_deux_heures_avant_le_lever_du_soleil',
    'automation.dim_lights_based_on_sun_elevation_penombre',
    'automation.ne_pas_allumer_la_lumiere_de_la_salle_de_bain_quand_le_niveau_de_luminosite_est_suffisant_en_journee_supprimer_l_automatisation',
  ],
  card_mod: cardTint(R.stats[0], R.stats[1]),
};

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    { type: 'grid', column_span: 4, cards: [scenesRow()] },
    { type: 'grid', cards: salonSectionCards },
    { type: 'grid', cards: chambreSectionCards },
    { type: 'grid', cards: sdbWcSectionCards },
    { type: 'grid', cards: patioSectionCards },
    { type: 'grid', column_span: 4, cards: [statsRow] },
    { type: 'grid', column_span: 4, cards: [automationsList] },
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
  console.log('Vue lumieres réorganisée (4 colonnes pièces)');
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();
console.log(`sections: ${LUMIERES_VIEW.sections.length} | colonnes: ${LUMIERES_VIEW.max_columns}`);