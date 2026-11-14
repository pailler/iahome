// Lumieres : chaque lampe / couleur patio × 4 cartes (Compact, Light Entity, Luma, Bubble). Sans stats.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const mod = {
  compact: { style: 'ha-card { min-height: 92px; overflow: hidden; contain: layout style; }\n' },
  lightEntity: {
    style:
      'ha-card { min-height: 210px; max-height: 320px; overflow: auto; contain: layout style; }\n',
  },
  luma: { style: 'ha-card { min-height: 240px; overflow: hidden; contain: layout style; }\n' },
  bubble: { style: 'ha-card { min-height: 108px; overflow: hidden; contain: layout style; }\n' },
  gridWrap: {
    style: 'ha-card { overflow: hidden; margin-bottom: 8px; contain: layout; }\n',
  },
};

const lampDivider = () => ({ type: 'divider' });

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
  card_mod: mod.compact,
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
  card_mod: mod.lightEntity,
});

const lumaSingle = (entity, name, icon, title) => ({
  type: 'custom:luma-control-card',
  title,
  lights: [{ entity, name, icon }],
  show_header: true,
  theme: 'automatic',
  card_mod: mod.luma,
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
  card_mod: mod.bubble,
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
  card_mod: mod.bubble,
});

const fourLightGrid = (entity, label, icon) => ({
  type: 'grid',
  columns: 2,
  square: false,
  cards: [
    compactLight(entity, `Compact`, icon),
    lightEntity(entity, `Light Entity`),
    lumaSingle(entity, label, icon, `Luma`),
    bubbleSlider(entity, `Bubble`, icon),
  ],
  card_mod: mod.gridWrap,
});

const fourPatioColorGrid = (sceneId, label) => ({
  type: 'grid',
  columns: 2,
  square: false,
  cards: [
    compactLight('light.patio_lumiere_2', `Compact`, 'mdi:lightbulb', 76),
    lightEntity('light.patio_lumiere_2', `Light Entity`),
    lumaSingle('light.patio_lumiere_2', label, 'mdi:lightbulb', `Luma`),
    bubbleScene(sceneId, `Bubble`),
  ],
  card_mod: mod.gridWrap,
});

/** Section pleine largeur : séparateur + titre + grille 2×2 (pas de chevauchement). */
const lampSection = (title, subtitle, grid) => ({
  type: 'grid',
  column_span: 4,
  cards: [lampDivider(), sectionTitle(title, subtitle), grid],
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

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  theme: 'noctis',
  type: 'sections',
  max_columns: 4,
  sections: [
    { type: 'grid', column_span: 4, cards: [scenesChips] },
    lampSection('Salon', 'Compact · Light Entity · Luma · Bubble', fourLightGrid('light.salon_lumiere', 'Salon', 'mdi:track-light')),
    lampSection('Chevet', '4 styles — chambre', fourLightGrid('light.chevet_lumiere', 'Chevet', 'mdi:floor-lamp')),
    lampSection('Dressing', '4 styles — chambre', fourLightGrid('light.dressing_lumiere', 'Dressing', 'mdi:light-flood-down')),
    lampSection(
      'Salle de bain',
      '4 styles',
      fourLightGrid('light.salle_de_bain_lumiere_3', 'Salle de bain', 'mdi:ceiling-light'),
    ),
    lampSection('WC', '4 styles', fourLightGrid('light.wc', 'WC', 'mdi:toilet')),
    lampSection('Patio', '4 styles — lampe principale', fourLightGrid('light.patio_lumiere_2', 'Patio', 'mdi:bulkhead-light')),
    ...PATIO_COLORS.map(([scene, label]) =>
      lampSection(`Patio · couleur ${label}`, 'Scène couleur', fourPatioColorGrid(scene, label)),
    ),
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
if (idx < 0) views.push(LUMIERES_VIEW);
else views[idx] = LUMIERES_VIEW;
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('lumieres : 4 styles × chaque lampe + couleurs patio, sans statistiques');
console.log('sections:', LUMIERES_VIEW.sections.length);