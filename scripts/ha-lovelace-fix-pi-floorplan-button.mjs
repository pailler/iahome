// Vue pi : bouton Plan 3D — mur via script, navigation locale en appui long (évite écran blanc kiosque).
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const FLOORPLAN_MURAL = {
  action: 'call-service',
  service: 'script.mural_naviguer_mur',
  data: { path: '/lovelace/floorplan', ecran_id: 'floorplan' },
};

const FLOORPLAN_NAV = {
  action: 'navigate',
  navigation_path: '/lovelace/floorplan',
};

function isFloorplanNavCard(card) {
  if (!card || typeof card !== 'object') return false;
  const p = card.primary || card.name || '';
  const icon = card.icon || '';
  const tap = card.tap_action;
  const dataPath = tap?.data?.path;
  const navPath = tap?.navigation_path;
  return (
    /plan\s*3d|vue\s*3d/i.test(String(p)) ||
    icon === 'mdi:rotate-3d' ||
    dataPath === '/lovelace/floorplan' ||
    navPath === '/lovelace/floorplan' ||
    tap?.data?.ecran_id === 'floorplan'
  );
}

function patchCards(node) {
  let count = 0;
  if (!node || typeof node !== 'object') return count;
  if (Array.isArray(node)) {
    for (const item of node) count += patchCards(item);
    return count;
  }
  if (isFloorplanNavCard(node)) {
    node.tap_action = { ...FLOORPLAN_MURAL };
    node.hold_action = { ...FLOORPLAN_NAV };
    node.secondary = 'Mur : appui court · Ouvrir ici : appui long';
    count += 1;
  }
  if (Array.isArray(node.cards)) count += patchCards(node.cards);
  if (Array.isArray(node.sections)) count += patchCards(node.sections);
  return count;
}

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;

const cmd = (type, payload = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });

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

const url_path = 'lovelace';
const cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'pi');
if (idx < 0) {
  console.error('Vue pi introuvable');
  process.exit(1);
}

const patched = patchCards(views[idx]);
if (!patched) {
  console.error('Aucune carte floorplan/3D trouvée dans pi');
  process.exit(1);
}

// Thème ios-dark-mode absent → page pi blanche / erreur.
if (views[idx].theme === 'ios-dark-mode') {
  delete views[idx].theme;
  console.log('Vue pi : theme ios-dark-mode retiré');
}

await cmd('lovelace/config/save', { url_path, config: cfg });
const verify = await cmd('lovelace/config', { url_path, force: true });
const pi = verify.views.find((v) => v.path === 'pi');
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(pi, null, 2));

let tap = null;
function findTap(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach(findTap);
  if (isFloorplanNavCard(node)) tap = node.tap_action;
  if (node.cards) findTap(node.cards);
  if (node.sections) findTap(node.sections);
}
findTap(pi);

ws.close();
console.log('Cartes mises à jour:', patched);
console.log('tap_action floorplan:', JSON.stringify(tap));
if (tap?.service !== 'script.mural_naviguer_mur' || tap?.data?.path !== '/lovelace/floorplan') process.exit(2);

const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
for (const svc of ['script/mural_retour_accueil_lovelace', 'script/mural_naviguer_mur']) {
  const body =
    svc === 'script/mural_naviguer_mur'
      ? { path: '/lovelace/ecranmural', ecran_id: 'ecranmural' }
      : {};
  const r = await fetch(`${HA_URL}/api/services/${svc}`, { method: 'POST', headers, body: JSON.stringify(body) });
  console.log('service', svc, r.status);
}