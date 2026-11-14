// Corrige uniquement le bloc Light Entity : 6 lampes, sans card_mod ni option invalide.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const LIGHTS = [
  ['light.salon_lumiere', 'Salon'],
  ['light.chevet_lumiere', 'Chevet'],
  ['light.dressing_lumiere', 'Dressing'],
  ['light.salle_de_bain_lumiere_3', 'Salle de bain'],
  ['light.wc', 'WC'],
  ['light.patio_lumiere_2', 'Patio'],
];

/** Config strictement valide : entity + header + luminosité (voir light-entity-card setConfig). */
const lightEntityCard = (entity, header) => ({
  type: 'custom:light-entity-card',
  entity,
  header,
  brightness: true,
  shorten_cards: true,
  full_width_sliders: true,
});

const lightsSection = {
  type: 'grid',
  column_span: 4,
  cards: [
    {
      type: 'custom:mushroom-title-card',
      title: 'Lumières (Light Entity)',
      subtitle: '6 pièces — Salon, Chevet, Dressing, Sdb, WC, Patio',
    },
    {
      type: 'vertical-stack',
      cards: LIGHTS.map(([entity, header]) => lightEntityCard(entity, header)),
    },
  ],
};

function findLightEntityLightsIndex(sections) {
  return sections.findIndex(
    (sec) =>
      sec?.column_span === 4 &&
      sec.cards?.some(
        (c) => c.type === 'custom:mushroom-title-card' && c.title === 'Lumières (Light Entity)',
      ),
  );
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

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const viewIdx = cfg.views.findIndex((v) => v.path === 'lumieres');
if (viewIdx < 0) {
  console.error('Vue lumieres introuvable');
  process.exit(1);
}

const sections = cfg.views[viewIdx].sections || [];
const idx = findLightEntityLightsIndex(sections);
if (idx < 0) {
  console.error('Section Light Entity introuvable');
  process.exit(1);
}

sections[idx] = lightsSection;
cfg.views[viewIdx].sections = sections;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();

console.log('Light Entity :', LIGHTS.length, 'lampes, vertical-stack, card_mod retiré');
console.log('Options retirées : hide_header, color_temp, color_wheel, color_picker, card_mod');
console.log('Bubble / Mushroom / couleurs : inchangés');