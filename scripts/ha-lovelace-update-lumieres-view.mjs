// Lumieres : chaque lampe / couleur patio × 4 cartes (Compact, Light Entity, Luma, Bubble). Sans stats.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const noClip = {
  style: 'ha-card { overflow: visible !important; }\n',
};

const sectionTitle = (title, subtitle) => ({
  type: 'custom:mushroom-title-card',
  title,
  subtitle,
});

const compactLight = (entity, name, icon, height = 80) => ({
  type: 'custom:compact-light-card',
  entity,
  name,
  icon,
  height,
  font_size: 16,
  glow: true,
  icon_border: true,
  card_mod: noClip,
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
  card_mod: noClip,
});

const lumaSingle = (entity, name, icon, title) => ({
  type: 'custom:luma-control-card',
  title,
  lights: [{ entity, name, icon }],
  show_header: true,
  theme: 'automatic',
  card_mod: noClip,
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
  card_mod: noClip,
});

const bubbleScene = (sceneId, name, icon = 'mdi:lightbulb') => ({
  type: 'custom:bubble-card',
  card_type: 'button',
  button_type: 'name',
  name,
  icon,
  card_layout: 'large',
  show_icon: true,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
  card_mod: noClip,
});

/** 4 styles pour une entité light.* */
const fourLightStyles = (entity, label, icon) => ({
  type: 'vertical-stack',
  card_mod: noClip,
  cards: [
    sectionTitle(label, 'Compact · Light Entity · Luma · Bubble'),
    {
      type: 'grid',
      columns: 2,
      square: false,
      cards: [
        compactLight(entity, `Compact — ${label}`, icon),
        lightEntity(entity, `Light Entity — ${label}`),
        lumaSingle(entity, label, icon, `Luma — ${label}`),
        bubbleSlider(entity, `Bubble — ${label}`, icon),
      ],
    },
  ],
});

/** 4 styles pour une scène couleur patio (3× patio + 1× bubble scène). */
const fourPatioColorStyles = (sceneId, label) => ({
  type: 'vertical-stack',
  card_mod: noClip,
  cards: [
    sectionTitle(`Couleur ${label}`, 'Compact · Entity · Luma sur patio · Bubble scène'),
    {
      type: 'grid',
      columns: 2,
      square: false,
      cards: [
        compactLight('light.patio_lumiere_2', `Compact — ${label}`, 'mdi:lightbulb', 76),
        lightEntity('light.patio_lumiere_2', `Light Entity — ${label}`),
        lumaSingle('light.patio_lumiere_2', label, 'mdi:lightbulb', `Luma — ${label}`),
        bubbleScene(sceneId, `Bubble — ${label}`),
      ],
    },
  ],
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

const PATIO_COLORS = [
  ['scene.patio_couleur_rouge', 'Rouge'],
  ['scene.patio_couleur_verte_2', 'Vert'],
  ['scene.patio_couleur_bleue_2', 'Bleu'],
  ['scene.patio_couleur_jaune', 'Jaune'],
  ['scene.patio_couleur_violette', 'Violet'],
  ['scene.patio_couleur_blanche', 'Blanc'],
];

const salonCol = [fourLightStyles('light.salon_lumiere', 'Salon', 'mdi:track-light')];

const chambreCol = [
  fourLightStyles('light.chevet_lumiere', 'Chevet', 'mdi:floor-lamp'),
  fourLightStyles('light.dressing_lumiere', 'Dressing', 'mdi:light-flood-down'),
];

const sdbCol = [
  fourLightStyles('light.salle_de_bain_lumiere_3', 'Salle de bain', 'mdi:ceiling-light'),
  fourLightStyles('light.wc', 'WC', 'mdi:toilet'),
];

const patioCol = [
  fourLightStyles('light.patio_lumiere_2', 'Patio', 'mdi:bulkhead-light'),
  ...PATIO_COLORS.map(([scene, label]) => fourPatioColorStyles(scene, label)),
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
  ],
};

async function ensureResources(cmd) {
  const resources = await cmd('lovelace/resources');
  for (const url of ['/local/compact-light-card.js', '/local/luma-control-card.js']) {
    if (resources.some((r) => r.url?.startsWith(url))) continue;
    try {
      await cmd('lovelace/resources/create', { res_type: 'module', url });
      console.log('Ressource ajoutée:', url);
    } catch (e) {
      console.warn(url, e.message);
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
views[idx >= 0 ? idx : views.length] = LUMIERES_VIEW;
if (idx < 0) views.push(LUMIERES_VIEW);
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('lumieres : 4 styles × chaque lampe + couleurs patio, sans statistiques');
console.log('sections:', LUMIERES_VIEW.sections.length);