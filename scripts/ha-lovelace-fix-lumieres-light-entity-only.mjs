// @deprecated — la vue entière est gérée par ha-lovelace-lumieres-rebuild.mjs
// Bloc Light Entity : 6 sections, 1 carte par lampe (entity+header seulement). Bubble/Mushroom inchangés.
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

const ALLOWED_KEYS = new Set(['type', 'entity', 'header']);

/** Une seule carte par section : uniquement les clés reconnues par light-entity-card. */
const lightEntityCard = (entity, header) => {
  const card = {
    type: 'custom:light-entity-card',
    entity,
    header,
  };
  for (const k of Object.keys(card)) {
    if (!ALLOWED_KEYS.has(k)) throw new Error(`clé interdite: ${k}`);
  }
  return card;
};

const oneLightSection = (entity, header) => ({
  type: 'grid',
  column_span: 4,
  cards: [lightEntityCard(entity, header)],
});

function findLightEntityBlockStart(sections) {
  const byTitle = sections.findIndex((sec) =>
    sec.cards?.some(
      (c) => c.type === 'custom:mushroom-title-card' && c.title === 'Lumières (Light Entity)',
    ),
  );
  if (byTitle >= 0) return byTitle;

  const byStack = sections.findIndex((sec) =>
    sec.cards?.some(
      (c) =>
        c.type === 'vertical-stack' &&
        c.cards?.some((x) => x.type === 'custom:light-entity-card'),
    ),
  );
  if (byStack >= 0) return byStack;

  return sections.findIndex((sec) =>
    sec.cards?.some((c) => c.type === 'custom:light-entity-card'),
  );
}

function countLightEntityTail(sections, start) {
  let n = 0;
  for (let i = start; i < sections.length; i++) {
    const onlyLe = sections[i].cards?.every(
      (c) => c.type === 'custom:light-entity-card' || c.type === 'custom:mushroom-title-card',
    );
    const hasLe = sections[i].cards?.some((c) => c.type === 'custom:light-entity-card');
    const hasBubble = sections[i].cards?.some((c) => c.type === 'custom:bubble-card');
    const hasMushroom = sections[i].cards?.some((c) => c.type === 'custom:mushroom-light-card');
    if (hasBubble || hasMushroom) break;
    if (hasLe || (onlyLe && sections[i].cards?.some((c) => c.type === 'custom:mushroom-title-card'))) n++;
    else if (n > 0) break;
  }
  return n || 1;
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
const preserveCount = Math.min(5, sections.length);
const head = sections.slice(0, preserveCount);
const start = findLightEntityBlockStart(sections);
const tailLen = start >= 0 ? countLightEntityTail(sections, start) : 0;

if (start >= 0 && start < preserveCount) {
  console.warn('Bloc Light Entity dans les sections préservées — remplacement à partir index', start);
}

const newLightSections = LIGHTS.map(([entity, header]) => oneLightSection(entity, header));
const nextSections = start >= preserveCount
  ? [...head, ...newLightSections]
  : [...sections.slice(0, start), ...newLightSections];

cfg.views[viewIdx].sections = nextSections;
await cmd('lovelace/config/save', { url_path, config: cfg });

const verify = await cmd('lovelace/config', { url_path, force: true });
const leCards = verify.views[viewIdx].sections
  .flatMap((s) => s.cards || [])
  .filter((c) => c.type === 'custom:light-entity-card');

console.log('\n=== Vérification API ===');
console.log('sections totales:', verify.views[viewIdx].sections.length);
console.log('cartes light-entity:', leCards.length);
for (const c of leCards) {
  const keys = Object.keys(c);
  const extra = keys.filter((k) => !ALLOWED_KEYS.has(k));
  console.log(c.entity, c.header, 'clés:', keys.join(','), extra.length ? `INVALIDES: ${extra}` : 'OK');
}
ws.close();

if (leCards.length !== 6) {
  console.error('Échec: attendu 6 cartes light-entity');
  process.exit(1);
}

console.log('\nRetiré: mushroom-title, vertical-stack, grid imbriqué, shorten_cards, brightness, card_mod');
console.log('Bubble / Mushroom (sections 0–4) : inchangées si index ≥ 5');