// Reconstruction lumieres : API live, séparateurs, thème noctis (sombre), Light Entity = cartes HA light.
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

const PATIO_COLORS = [
  ['scene.patio_couleur_rouge', 'Rouge'],
  ['scene.patio_couleur_verte_2', 'Vert'],
  ['scene.patio_couleur_bleue_2', 'Bleu'],
  ['scene.patio_couleur_jaune', 'Jaune'],
  ['scene.patio_couleur_violette', 'Violet'],
  ['scene.patio_couleur_blanche', 'Blanc'],
];

/** Trait de séparation visible entre styles (sans card_mod). */
const styleSeparator = (label) => ({
  type: 'grid',
  cards: [
    { type: 'divider' },
    { type: 'divider' },
    {
      type: 'markdown',
      content: `**${label}**`,
    },
    { type: 'divider' },
  ],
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

/** Scènes patio : carte native (Bubble name + tap_action racine = erreur de config). */
const patioSceneButton = (sceneId, name) => ({
  type: 'button',
  name,
  icon: 'mdi:palette',
  show_name: true,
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

const LUMIERES_VIEW = {
  title: 'Lumières',
  path: 'lumieres',
  icon: 'mdi:lamp',
  // Pas de theme vue : get_themes renvoie {} (noctis/ios-dark-mode absents côté frontend).
  type: 'sections',
  max_columns: 4,
  sections: [
    section(
      {
        type: 'markdown',
        content: '## Bubble — lampes',
      },
      grid(
        3,
        LIGHTS.map(([e, n, i]) => bubbleLight(e, n, i)),
      ),
    ),
    section(
      {
        type: 'markdown',
        content: '### Patio · thèmes couleurs',
      },
      grid(
        3,
        PATIO_COLORS.map(([id, name]) => patioSceneButton(id, name)),
      ),
    ),
    styleSeparator('——— Mushroom ———'),
    section(
      {
        type: 'markdown',
        content: '## Mushroom — lampes',
      },
      grid(
        3,
        LIGHTS.map(([e, n, i]) => mushroomLight(e, n, i)),
      ),
    ),
    styleSeparator('——— Light Entity ———'),
    section(
      {
        type: 'markdown',
        content:
          '## Light Entity — 6 lampes\n' +
          '*Cartes intégrées Home Assistant (le custom Light Entity provoquait des erreurs de configuration).*',
      },
      grid(
        2,
        LIGHTS.map(([e, n]) => haLight(e, n)),
      ),
    ),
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
console.log('theme:', v.theme ?? '(global)', '| sections:', v.sections.length);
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