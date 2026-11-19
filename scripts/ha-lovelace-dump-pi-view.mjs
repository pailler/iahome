import { readFileSync, writeFileSync } from 'node:fs';
const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const q = new Map();
let id = 0;
const cmd = (t, p = {}) =>
  new Promise((r, j) => {
    const i = ++id;
    q.set(i, { r, j });
    ws.send(JSON.stringify({ id: i, type: t, ...p }));
  });
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
  if (m.type === 'auth_ok')
    cmd('lovelace/config', { url_path: 'lovelace', force: true }).then((cfg) => {
      const v = (cfg.views || []).find((x) => x.path === 'pi');
      writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(v, null, 2));
      const raw = JSON.stringify(v);
      console.log('Son Pi HDMI', raw.includes('Son du Pi — sortie mur (HDMI)') ? 'OK' : 'MISSING');
      console.log('Bose BT', raw.includes('Enceinte Bose — Bluetooth depuis le Pi') ? 'OK' : 'MISSING');
      console.log('merged Son', raw.includes('vertical-stack-in-card') ? 'STILL THERE' : 'absent OK');
      ws.close();
    });
  if (m.id && q.has(m.id)) {
    const { r, j } = q.get(m.id);
    q.delete(m.id);
    m.success === false ? j(m.error) : r(m.result);
  }
};