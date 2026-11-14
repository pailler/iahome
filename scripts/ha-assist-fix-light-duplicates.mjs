// Réduit les doublons Assist : groupes ZHA/HA exposés en même temps que les lampes individuelles.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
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

const hideFromAssist = async (entity_ids, note) => {
  await cmd('homeassistant/expose_entity', {
    should_expose: false,
    entity_ids,
    assistants: ['conversation'],
  });
  console.log('Assist OFF:', entity_ids.join(', '), note ? `— ${note}` : '');
};

const setAliases = async (entity_id, aliases) => {
  await cmd('config/entity_registry/update', { entity_id, aliases });
  console.log('Aliases:', entity_id, '→', aliases.join(', '));
};

await hideFromAssist(
  ['light.texas_instruments_coordinator_test'],
  'groupe ZHA (salon+wc+chevet+sdb) doublonnait chaque lampe',
);
await hideFromAssist(['light.toutes_les_lumieres'], 'doublon de « Toutes les lampes »');
await hideFromAssist(['light.boitier_lumiere'], 'ESP capteur, pas lampe de pièce');
await hideFromAssist(['light.tz3210_trm3l2aw_ts0503b_lumiere'], 'appareil ZHA test');

await setAliases('light.wc', ['toilettes', 'lampe des toilettes', 'WC']);
await setAliases('light.salon_lumiere', ['salon', 'lampe du salon', 'lumière du salon']);
await setAliases('light.chevet_lumiere', ['chevet', 'lampe de chevet']);
await setAliases('light.dressing_lumiere', ['dressing', 'lampe du dressing']);
await setAliases('light.salle_de_bain_lumiere_3', ['salle de bain', 'lampe de la salle de bain']);
await setAliases('light.patio_lumiere_2', ['patio', 'lampe du patio']);
await setAliases('light.toutes_les_lampes', ["tout l'appartement", 'éteindre tout', 'toutes les lampes']);

ws.close();
console.log('Terminé.');