// Reconstruction lumieres : API live, sections + heading/divider natifs, light HA native.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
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

/** [sceneId, label, fond plein, texte] — couleurs saturées pour lisibilité. */
const PATIO_COLORS = [
  ['scene.patio_couleur_rouge', 'Rouge', '#e53935', '#ffffff'],
  ['scene.patio_couleur_verte_2', 'Vert', '#43a047', '#ffffff'],
  ['scene.patio_couleur_bleue_2', 'Bleu', '#1e88e5', '#ffffff'],
  ['scene.patio_couleur_jaune', 'Jaune', '#fdd835', '#212121'],
  ['scene.patio_couleur_violette', 'Violet', '#8e24aa', '#ffffff'],
  ['scene.patio_couleur_blanche', 'Blanc', '#ffffff', '#212121'],
];

/** Scène « mode défaut » par lampe (ordre : salon … patio). */
const DEFAULT_SCENES = [
  ['scene.mode_defaut_lampe_du_salon', 'Salon', 'mdi:track-light'],
  ['scene.mode_defaut_lampe_de_chevet', 'Chevet', 'mdi:floor-lamp'],
  ['scene.mode_defaut_lampe_du_dressing', 'Dressing', 'mdi:light-flood-down'],
  ['scene.mode_defaut_lampe_de_salle_de_bain', 'Salle de bain', 'mdi:ceiling-light'],
  ['scene.mode_defaut_lampe_des_toilettes', 'WC', 'mdi:toilet'],
  ['scene.patio_mode_veilleuse', 'Patio', 'mdi:bulkhead-light'],
];

const DURATION_SENSORS = [
  ['sensor.duree_allumage_chevet', 'Chevet'],
  ['sensor.duree_allumage_salle_de_bain', 'Salle de bain'],
  ['sensor.duree_allumage_dressing', 'Dressing'],
  ['sensor.duree_allumage_toilettes', 'WC'],
  ['sensor.duree_allumage_patio', 'Patio'],
  ['sensor.duree_allumage_salon', 'Salon'],
  ['sensor.lampe_du_salon_duree_allumage_2', 'Salon'],
];

const heading = (text, icon) => ({
  type: 'heading',
  heading: text,
  heading_style: 'title',
  ...(icon ? { icon } : {}),
});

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

/** Fond plein visible : custom:button-card (card-mod sur bouton HA ne peint pas la carte). */
const patioSceneButton = (sceneId, name, background, textColor) => ({
  type: 'custom:button-card',
  name,
  icon: 'mdi:lightbulb',
  show_name: true,
  show_icon: true,
  show_state: false,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
  styles: {
    card: [
      {
        'background-color': background,
        'box-shadow': 'none',
        '-webkit-box-shadow': 'none',
        border:
          name === 'Blanc'
            ? '1px solid rgba(0,0,0,0.12)'
            : 'none',
        height: '72px',
      },
    ],
    name: [{ color: textColor, 'font-weight': 'bold' }],
    icon: [{ color: textColor }],
    img_cell: [{ 'background-color': 'transparent' }],
    grid: [{ 'grid-template-areas': '"i n"', 'grid-template-columns': 'min-content auto' }],
  },
});

const mushroomLight = (entity, name, icon) => ({
  type: 'custom:mushroom-light-card',
  entity,
  name,
  icon,
  layout: 'horizontal',
  use_light_color: true,
  show_brightness_control: true,
});

/** Carte intégrée HA : fiable (custom:light-entity-card cassait la vue). */
const haLight = (entity, name) => ({
  type: 'light',
  entity,
  name,
});

const grid = (columns, cards) => ({
  type: 'grid',
  columns,
  square: false,
  cards,
});

const section = (...cards) => ({
  type: 'grid',
  cards,
});

/** Placement colonne (grille 12) dans une vue sections à 4 colonnes. */
const gridCol = (card, columns) => ({
  ...card,
  grid_options: { columns },
});

const defaultSceneButton = (sceneId, name, icon) => ({
  type: 'button',
  name,
  icon,
  show_name: true,
  show_icon: true,
  show_state: false,
  tap_action: {
    action: 'call-service',
    service: 'scene.turn_on',
    target: { entity_id: sceneId },
  },
});

function buildLumieresView({ durationEntityIds, defaultSceneIds }) {
  const durationEntities = durationEntityIds.map((entity_id) => ({ entity_id }));
  const defaultButtons = DEFAULT_SCENES.filter(([id]) => defaultSceneIds.has(id)).map(([id, name, icon]) =>
    defaultSceneButton(id, name, icon),
  );

  const sidebarStack = {
    type: 'vertical-stack',
    cards: [
      heading('Historique & statistiques', 'mdi:chart-line'),
      {
        type: 'history-graph',
        hours_to_show: 168,
        entities: LIGHTS.map(([entity]) => ({ entity })),
      },
      ...(durationEntities.length
        ? [
            {
              type: 'entities',
              title: 'Durée d’allumage (7 jours)',
              state_color: true,
              entities: durationEntities,
            },
          ]
        : []),
      heading('Valeurs par défaut', 'mdi:backup-restore'),
      grid(2, defaultButtons.length ? defaultButtons : [{ type: 'divider' }]),
    ],
  };

  const bubblePatioStack = {
    type: 'vertical-stack',
    cards: [
      heading('Bubble — lampes', 'mdi:chart-bubble'),
      grid(
        3,
        LIGHTS.map(([e, n, i]) => bubbleLight(e, n, i)),
      ),
      heading('Patio · couleurs', 'mdi:palette'),
      grid(
        3,
        PATIO_COLORS.map(([id, name, bg, fg]) => patioSceneButton(id, name, bg, fg)),
      ),
    ],
  };

  return {
    title: 'Lumières',
    path: 'lumieres',
    icon: 'mdi:lamp',
    type: 'sections',
    max_columns: 4,
    sections: [
      section(
        gridCol(sidebarStack, 4),
        gridCol(bubblePatioStack, 8),
      ),
      section(
        { type: 'divider' },
        heading('Mushroom — lampes', 'mdi:mushroom'),
        grid(
          3,
          LIGHTS.map(([e, n, i]) => mushroomLight(e, n, i)),
        ),
      ),
      section(
        { type: 'divider' },
        heading('Lampes intégrées Home Assistant', 'mdi:lightbulb'),
        grid(
          2,
          LIGHTS.map(([e, n]) => haLight(e, n)),
        ),
      ),
    ],
  };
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

const states = await cmd('get_states');
const known = new Set(states.map((s) => s.entity_id));
const durationEntityIds = [];
const seenPiece = new Set();
for (const [id, label] of DURATION_SENSORS) {
  if (!known.has(id) || seenPiece.has(label)) continue;
  seenPiece.add(label);
  durationEntityIds.push(id);
}
const defaultSceneIds = new Set(DEFAULT_SCENES.map(([id]) => id).filter((id) => known.has(id)));
const LUMIERES_VIEW = buildLumieresView({ durationEntityIds, defaultSceneIds });
console.log(
  'durées:',
  durationEntityIds.join(', ') || '(aucune)',
  '| défauts:',
  [...defaultSceneIds].join(', '),
);

const url_path = 'lovelace';
let cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'lumieres');
if (idx < 0) views.push(LUMIERES_VIEW);
else views[idx] = LUMIERES_VIEW;
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });

const verify = await cmd('lovelace/config', { url_path, force: true });
const v = verify.views.find((x) => x.path === 'lumieres');
writeFileSync('scripts/.lumieres-live.json', JSON.stringify(v, null, 2));

const haLights = v.sections
  .flatMap((s) => s.cards || [])
  .flatMap((c) => (c.type === 'grid' ? c.cards : [c]))
  .filter((c) => c?.type === 'light');

const bubbleScenes = v.sections
  .flatMap((s) => s.cards || [])
  .flatMap((c) => (c.type === 'grid' ? c.cards : [c]))
  .filter((c) => c?.type === 'custom:bubble-card' && c.button_type === 'name');

const badBubble = bubbleScenes.filter((c) => 'entity' in c);
const leCustom = JSON.stringify(v).includes('custom:light-entity-card');

ws.close();

console.log('Vue lumieres reconstruite');
const markdownCards = v.sections
  .flatMap((s) => s.cards || [])
  .filter((c) => c?.type === 'markdown').length;
const headingCards = v.sections
  .flatMap((s) => s.cards || [])
  .filter((c) => c?.type === 'heading').length;
console.log('theme:', v.theme ?? '(global)', '| sections:', v.sections.length);
console.log('markdown (doit être 0):', markdownCards, '| heading:', headingCards);
const patioButtons = JSON.stringify(v).includes('custom:bubble-card') &&
  v.sections
    .flatMap((s) => s.cards || [])
    .flatMap((c) => (c.type === 'grid' ? c.cards : [c]))
    .filter((c) => c?.type === 'custom:bubble-card' && c.button_type === 'name').length;
console.log('bubble name sans entity (doit être 0):', patioButtons);
console.log('cartes type light (bloc Light Entity):', haLights.length, haLights.map((c) => c.entity).join(', '));
console.log('bubble scènes avec entity (doit être 0):', badBubble.length);
console.log('custom:light-entity-card présent (doit être false):', leCustom);
console.log('Dump:', 'scripts/.lumieres-live.json');