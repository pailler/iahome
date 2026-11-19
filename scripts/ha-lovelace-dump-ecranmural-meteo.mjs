// Dump colonne météo (ecranmural) pour diagnostic.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;
const cmd = (type, payload = {}) =>
  new Promise((res, rej) => {
    const id = ++msgId;
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });

await new Promise((res) => {
  ws.onopen = res;
});
await new Promise((res, rej) => {
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
    if (msg.type === 'auth_ok') res();
    if (msg.type === 'auth_invalid') rej(new Error('auth_invalid'));
    if (msg.id && queue.has(msg.id)) {
      const { res: r, rej: rj } = queue.get(msg.id);
      queue.delete(msg.id);
      msg.success === false ? rj(new Error(msg.error?.message || 'echec')) : r(msg.result);
    }
  };
});

const cfg = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
const ecran = (cfg.views || []).find((v) => v.path === 'ecranmural');
const stacks = [];
for (const sec of ecran?.sections || []) {
  for (const col of sec.cards || []) {
    if (col.type === 'vertical-stack') stacks.push(col);
  }
}
writeFileSync('scripts/.ecranmural-meteo-stacks.json', JSON.stringify(stacks, null, 2));
console.log('stacks', stacks.length, '→ scripts/.ecranmural-meteo-stacks.json');
ws.close();