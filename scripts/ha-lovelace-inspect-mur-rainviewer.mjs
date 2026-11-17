import { readFileSync } from 'node:fs';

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
const v = (cfg.views || []).find((x) => x.path === 'mur-carte-rainviewer');
const card = v?.cards?.[0];
if (!card) {
  console.log('missing_view');
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      type: card.type,
      data_source: card.data_source,
      map_style: card.map_style,
      has_custom_tile: Boolean(card.custom_tile_url),
      has_carto_key: Boolean(card.carto_api_key),
    },
    null,
    2,
  ),
);
ws.close();