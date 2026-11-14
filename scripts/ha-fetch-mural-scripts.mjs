import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;
const cmd = (type, payload = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
  if (msg.type === 'auth_ok') cmd('config/script/config', {}).then((r) => {
    const pick = Object.fromEntries(
      Object.entries(r || {}).filter(([k]) => k.startsWith('mural_')),
    );
    writeFileSync('scripts/.ha-mural-scripts.json', JSON.stringify(pick, null, 2));
    console.log(Object.keys(pick));
    ws.close();
  });
  if (msg.id && queue.has(msg.id)) {
    const { res, rej } = queue.get(msg.id);
    queue.delete(msg.id);
    msg.success === false ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  }
});