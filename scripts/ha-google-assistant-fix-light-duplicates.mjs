// Retire de Google Home les lights qui doublonnent une lampe de pièce (cloud.google_assistant).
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

const hideFromGoogle = async (entity_ids, note) => {
  await cmd('homeassistant/expose_entity', {
    should_expose: false,
    entity_ids,
    assistants: ['cloud.google_assistant'],
  });
  console.log('Google Home OFF:', entity_ids.join(', '), note ? `— ${note}` : '');
};

const HIDE = [
  ['light.texas_instruments_coordinator_test', 'groupe ZHA (salon, chevet, WC, sdb)'],
  ['light.toutes_les_lumieres', 'doublon de « Toutes les lampes »'],
  ['light.boitier_lumiere', 'ESP, pas une lampe pièce'],
  ['light.tz3210_trm3l2aw_ts0503b_lumiere', 'appareil test'],
  ['light.lampe_youtube', '2e lumière zone salon avec « salon »'],
];

for (const [eid, note] of HIDE) {
  await hideFromGoogle([eid], note);
}

ws.close();

const sync = await fetch(`${HA_URL}/api/services/google_assistant/request_sync`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: '{}',
});
console.log('google_assistant.request_sync:', sync.status);