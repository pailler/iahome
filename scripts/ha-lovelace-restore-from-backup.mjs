// Restaure le dashboard lovelace depuis un fichier .storage (data.config) + API save.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const backupPath =
  process.argv[2] ||
  '\\\\192.168.1.51\\config\\.storage\\lovelace.lovelace.bak-pi-favoris-20261128-193810';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const envelope = JSON.parse(readFileSync(backupPath, 'utf8'));
const config = envelope.data?.config ?? envelope.config ?? envelope;
if (!config?.views) {
  console.error('Config invalide:', backupPath);
  process.exit(1);
}

const pi = config.views.find((v) => v.path === 'pi');
const sec = pi?.sections?.[0];
const hero = sec?.cards?.[0];
console.log('backup', backupPath);
console.log('pi_favori_sample', {
  layout: hero?.layout,
  has_aspect: /aspect-ratio/.test(hero?.card_mod?.style || ''),
  header_square: sec?.square,
  header_columns: sec?.columns,
});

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
  ws.addEventListener('error', () => rej(new Error('ws')), { once: true });
});
await new Promise((res, rej) => {
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
    if (msg.type === 'auth_ok') res();
    if (msg.type === 'auth_invalid') rej(new Error('auth'));
    if (msg.id && queue.has(msg.id)) {
      const { res: r, rej: rj } = queue.get(msg.id);
      queue.delete(msg.id);
      msg.success === false ? rj(msg.error) : r(msg.result);
    }
  });
});

await cmd('lovelace/config/save', { url_path: 'lovelace', config });
console.log('lovelace_restored_ok');
ws.close();