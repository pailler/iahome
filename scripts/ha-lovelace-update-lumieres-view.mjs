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

const HERO_ICON_PX = 420;
const HERO_CARD_MIN = 520;
const PATIO_ICON_PX = 180;
const PATIO_CARD_MIN = 248;
const SCENE_ICON_PX = 80;

/** Icône ~400 px : remplit la carte principale, texte en bas (sans transform scale). */
const iconBoostHero = `
mushroom-card {
  height: 100% !important;
  min-height: ${HERO_CARD_MIN - 40}px !important;
}
mushroom-state-info {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: space-between !important;
  width: 100% !important;
  min-height: ${HERO_CARD_MIN - 56}px !important;
}
mushroom-shape-icon {
  --icon-size: ${HERO_ICON_PX}px !important;
  --shape-size: ${HERO_ICON_PX + 48}px !important;
  width: min(100%, ${HERO_ICON_PX + 48}px) !important;
  height: min(78vw, ${HERO_ICON_PX + 48}px) !important;
  max-height: 440px !important;
  margin: 0 auto !important;
  flex: 1 1 auto !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}
mushroom-shape-icon ha-icon,
.icon,
ha-icon {
  --mdc-icon-size: ${HERO_ICON_PX}px !important;
  width: 100% !important;
  height: 100% !important;
  max-width: ${HERO_ICON_PX}px !important;
  max-height: ${HERO_ICON_PX}px !important;
  font-size: ${HERO_ICON_PX}px !important;
}
.state-info-container,
.state-info {
  flex: 0 0 auto !important;
  margin-top: 4px !important;
  width: 100% !important;
  text-align: center !important;
  padding-bottom: 4px !important;
}
`;

const iconBoostScene = `
mushroom-shape-icon {
  --icon-size: ${SCENE_ICON_PX}px !important;
  --shape-size: ${SCENE_ICON_PX + 16}px !important;
  margin: 4px auto !important;
}
mushroom-shape-icon ha-icon,
ha-icon {
  --mdc-icon-size: ${SCENE_ICON_PX}px !important;
  font-size: ${SCENE_ICON_PX}px !important;
}
`;

/** Patio couleurs : icône ~180 px + libellé lisible en bas. */
const iconBoostPatio = `
mushroom-card {
  height: 100% !important;
}
mushroom-state-info {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: space-between !important;
  min-height: ${PATIO_CARD_MIN - 24}px !important;
  width: 100% !important;
}
mushroom-shape-icon {
  --icon-size: ${PATIO_ICON_PX}px !important;
  --shape-size: ${PATIO_ICON_PX + 28}px !important;
  margin: 8px auto 4px !important;
  flex: 1 1 auto !important;
}
mushroom-shape-icon ha-icon,
ha-icon {
  --mdc-icon-size: ${PATIO_ICON_PX}px !important;
  width: ${PATIO_ICON_PX}px !important;
  height: ${PATIO_ICON_PX}px !important;
  font-size: ${PATIO_ICON_PX}px !important;
}
.state-info-container {
  flex: 0 0 auto !important;
  width: 100% !important;
  text-align: center !important;
  padding: 0 6px 10px !important;
}
.primary {
  line-height: 1.25 !important;
  white-space: normal !important;
  overflow: visible !important;
}
`;

const onHue = (lightId, hue) =>
  `{% if is_state('${lightId}', 'on') %}${hue}{% else %}disabled{% endif %}`;

/** Style par lampe : icône pièce + teinte quand allumé. */
const STYLE = {
  salon: { icon: 'mdi:track-light', accent: R.salon, hue: 'amber' },
  chevet: { icon: 'mdi:floor-lamp', accent: R.chambre, hue: 'purple' },
  dressing: { icon: 'mdi:light-flood-down', accent: R.dressing, hue: 'blue' },
  sdb: { icon: 'mdi:ceiling-light', accent: R.sdb, hue: 'cyan' },
  wc: { icon: 'mdi:toilet', accent: R.wc, hue: 'grey' },
  patio: { icon: 'mdi:bulkhead-light', accent: R.patio, hue: 'green' },
  tout: { icon: 'mdi:home-lightning-bolt', accent: R.global, hue: 'amber' },
};

const cardFrame = (accent) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 16px;\n` +
    `  border-left: 4px solid ${accent};\n` +
    `  box-shadow: none;\n` +
    `  margin: 0;\n` +
    `  overflow: visible !important;\n` +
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

/** Carte principale : icône pièce géante, couleur si allumé. */
const lampHero = (entity, label, { icon, accent, hue }) => ({
  type: 'custom:mushroom-template-card',
  entity,
  primary: label,
  secondary:
    "{% if is_state(entity, 'on') %}Allumé{% else %}Éteint{% endif %}",
  icon,
  icon_color: onHue(entity, hue),
  layout: 'vertical',
  fill_container: true,
  tap_action: { action: 'toggle' },
  hold_action: { action: 'more-info' },
  card_mod: {
    style:
      cardFrame(accent).style +
      `ha-card {\n` +
      `  min-height: ${HERO_CARD_MIN}px !important;\n` +
      `  overflow: visible !important;\n` +
      `  padding: 8px 12px 16px !important;\n` +
      `  background: var(--card-background-color);\n` +
      `}\n` +
      `${iconBoostHero}\n` +
      `.primary { font-size: 1.15rem !important; font-weight: 700; margin-top: 4px; }\n` +
      `.secondary { font-size: 0.95rem !important; }\n`,
  },
});

/** Luminosité — bandeau compact sous l’ampoule. */
const lampBrightness = (entity, accent) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name: 'Luminosité',
  icon: 'mdi:brightness-6',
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
      `  min-height: 88px !important;\n` +
      `  overflow: visible !important;\n` +
      `  padding: 10px 12px !important;\n` +
      `}\n` +
      `.primary, .card-header { display: none !important; }\n` +
      `mushroom-light-brightness-control { height: 40px !important; min-height: 40px !important; width: 100%; }\n`,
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
      `ha-card {\n` +
      `  min-height: 52px !important;\n` +
      `  overflow: visible !important;\n` +
      `  padding: 8px 12px !important;\n` +
      `  opacity: 0.95;\n` +
      `}\n` +
      `.primary { font-size: 0.85rem !important; white-space: nowrap; }\n` +
      `.secondary { font-size: 0.9rem !important; white-space: nowrap; }\n`,
  },
});

/** Bloc uniforme : héros + luminosité + durée (optionnel). */
const lampStack = (entity, label, sensor, style) => {
  const cards = [lampHero(entity, label, style), lampBrightness(entity, style.accent)];
  if (sensor) cards.push(lampDuration(sensor, style.accent));
  return {
    type: 'vertical-stack',
    card_mod: { style: 'ha-card { overflow: visible !important; background: transparent; box-shadow: none; }\n' },
    cards,
  };
};

/** Scène rapide — même icône/couleur que la lampe de la pièce, logo géant. */
const sceneChip = (sceneEntity, label, lightEntity, style) => ({
  type: 'custom:mushroom-template-card',
  entity: lightEntity,
  primary: label,
  icon: style.icon,
  icon_color: onHue(lightEntity, style.hue),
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
      `  min-height: 168px !important;\n` +
      `  overflow: visible !important;\n` +
      `  border-radius: 12px;\n` +
      `  border-top: 4px solid ${style.accent};\n` +
      `  box-shadow: none;\n` +
      `  padding: 6px 4px 10px !important;\n` +
      `}\n` +
      `.primary { font-size: 0.82rem !important; font-weight: 600; text-align: center; }\n` +
      `${iconBoostScene}\n`,
  },
});

const scenesRow = {
  type: 'grid',
  columns: 8,
  square: false,
  cards: [
    sceneChip('scene.mode_defaut_lampe_du_salon', 'Salon', 'light.salon_lumiere', STYLE.salon),
    sceneChip('scene.mode_defaut_lampe_de_chevet', 'Chevet', 'light.chevet_lumiere', STYLE.chevet),
    sceneChip('scene.mode_defaut_lampe_du_dressing', 'Dress.', 'light.dressing_lumiere', STYLE.dressing),
    sceneChip(
      'scene.mode_defaut_lampe_de_salle_de_bain',
      'SDB',
      'light.salle_de_bain_lumiere_3',
      STYLE.sdb,
    ),
    sceneChip('scene.mode_defaut_lampe_des_toilettes', 'WC', 'light.wc', STYLE.wc),
    sceneChip('scene.patio_mode_veilleuse', 'Patio', 'light.patio_lumiere_2', STYLE.patio),
    {
      type: 'custom:mushroom-template-card',
      entity: 'light.toutes_les_lumieres',
      primary: 'Tout',
      icon: STYLE.tout.icon,
      icon_color: onHue('light.toutes_les_lumieres', STYLE.tout.hue),
      layout: 'vertical',
      fill_container: true,
      tap_action: { action: 'toggle' },
      card_mod: {
        style:
          `ha-card { min-height: 168px !important; overflow: visible !important; border-radius: 12px; border-top: 4px solid ${STYLE.tout.accent}; box-shadow: none; padding: 6px 4px 10px !important; }\n` +
          `.primary { font-size: 0.82rem !important; font-weight: 600; text-align: center; }\n` +
          `${iconBoostScene}\n`,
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

/** Couleur patio — ampoule colorée géante (pas l’icône pièce). */
const patioColorBtn = (sceneEntity, label, accent, iconHue) => ({
  type: 'custom:mushroom-template-card',
  entity: 'light.patio_lumiere_2',
  primary: label,
  icon: 'mdi:lightbulb',
  icon_color: iconHue,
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
      `  min-height: ${PATIO_CARD_MIN}px !important;\n` +
      `  overflow: visible !important;\n` +
      `  border-radius: 12px;\n` +
      `  border-left: 5px solid ${accent};\n` +
      `  box-shadow: none;\n` +
      `  padding: 4px 8px 0 !important;\n` +
      `}\n` +
      `.primary { font-size: 1.05rem !important; font-weight: 700; text-align: center; }\n` +
      `${iconBoostPatio}\n`,
  },
});

const salonCol = [
  colTitle('Salon', 'Séjour', 'mdi:sofa', R.salon),
  lampStack('light.salon_lumiere', 'Lampe salon', null, STYLE.salon),
];

const chambreCol = [
  colTitle('Chambre', 'Chevet & dressing', 'mdi:bed', R.chambre),
  lampStack('light.chevet_lumiere', 'Chevet', 'sensor.duree_allumage_chevet', STYLE.chevet),
  lampStack('light.dressing_lumiere', 'Dressing', 'sensor.duree_allumage_dressing', STYLE.dressing),
];

const sdbCol = [
  colTitle('Salle de bain & WC', 'Humide', 'mdi:shower', R.sdb),
  lampStack('light.salle_de_bain_lumiere_3', 'S. de bain', 'sensor.duree_allumage_salle_de_bain', STYLE.sdb),
  lampStack('light.wc', 'Toilettes', 'sensor.duree_allumage_toilettes', STYLE.wc),
];

const patioCol = [
  colTitle('Patio', 'Extérieur', 'mdi:outdoor-lamp', R.patio),
  lampStack('light.patio_lumiere_2', 'Lampe patio', 'sensor.duree_allumage_patio', STYLE.patio),
  colTitle('Couleurs patio', 'Scènes', 'mdi:palette', R.patio),
  patioColorBtn('scene.patio_couleur_rouge', 'Rouge', '#ef4444', 'red'),
  patioColorBtn('scene.patio_couleur_verte_2', 'Vert', '#22c55e', 'green'),
  patioColorBtn('scene.patio_couleur_bleue_2', 'Bleu', '#3b82f6', 'blue'),
  patioColorBtn('scene.patio_couleur_jaune', 'Jaune', '#eab308', 'yellow'),
  patioColorBtn('scene.patio_couleur_violette', 'Violet', '#a855f7', 'deep-purple'),
  patioColorBtn('scene.patio_couleur_blanche', 'Blanc', '#e2e8f0', 'grey'),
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