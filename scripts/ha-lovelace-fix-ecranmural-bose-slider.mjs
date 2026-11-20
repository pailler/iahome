// Remplace le slider Chromecast (mural_bose_volume) par le volume Pi Bluetooth sur la vue ecranmural.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('Missing API_ACCESS_TOKEN');
  process.exit(1);
}

const piBtEntities = [
  {
    entity: 'input_boolean.mural_pi_bluetooth_bose',
    name: 'Son du mur sur la Bose (Bluetooth Pi)',
  },
  {
    entity: 'sensor.mural_pi_bluetooth_volume',
    name: 'Volume Bose — niveau réel (Pi)',
  },
  {
    entity: 'input_number.mural_pi_bluetooth_volume',
    name: 'Volume sur la Bose (routé depuis le Pi)',
    type: 'custom:slider-entity-row',
    full_row: true,
  },
  {
    type: 'section',
    label: 'Bose Chromecast (autre mode)',
  },
  {
    entity: 'input_boolean.mural_youtube_audio_bose',
    name: 'YouTube sur Bose via Chromecast (hors Bluetooth Pi)',
  },
  {
    entity: 'sensor.mural_bose_volume',
    name: 'Chromecast Bose (niveau)',
  },
  {
    entity: 'input_number.mural_bose_volume',
    name: 'Chromecast Bose (réglage)',
  },
];

function patchEntities(entities) {
  if (!entities?.length) return false;
  const hasOld =
    entities.some((e) => e?.entity === 'input_number.mural_bose_volume') &&
  !entities.some((e) => e?.entity === 'input_number.mural_pi_bluetooth_volume');
  if (!hasOld) return false;
  const out = [];
  let replaced = false;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (e?.type === 'section' && e?.label === 'Son Bose') {
      out.push({ type: 'section', label: 'Son Bose (Bluetooth depuis le Pi)' });
      out.push(...piBtEntities);
      replaced = true;
      while (i + 1 < entities.length) {
        const n = entities[i + 1];
        if (
          n?.entity === 'sensor.mural_bose_volume' ||
          n?.entity === 'input_number.mural_bose_volume'
        ) {
          i++;
          continue;
        }
        break;
      }
      continue;
    }
    out.push(e);
  }
  return replaced ? out : false;
}

function walkCards(cards, count = { n: 0 }) {
  for (const c of cards || []) {
    if (c?.type === 'vertical-stack' && c?.title === 'Mur — YouTube') {
      for (const inner of c.cards || []) {
        if (inner?.type === 'entities' && inner.entities) {
          const next = patchEntities(inner.entities);
          if (next) {
            inner.entities = next;
            count.n++;
          }
        }
      }
    }
    if (c?.type === 'entities' && c?.title === 'Mur — YouTube') {
      const next = patchEntities(c.entities);
      if (next) {
        c.entities = next;
        count.n++;
      }
    }
    if (c?.cards) walkCards(c.cards, count);
    if (c?.sections) for (const s of c.sections) walkCards(s.cards || [], count);
  }
  return count.n;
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

const cfg = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
const views = cfg.views || [];
const mural = views.find((v) => v.path === 'ecranmural');
let patched = 0;
if (mural) {
  for (const section of mural.sections || []) patched += walkCards(section.cards || []);
  for (const card of mural.cards || []) patched += walkCards([card]);
}
if (!patched) {
  console.warn('Aucune carte Mur — YouTube à corriger (déjà à jour ou introuvable)');
  process.exit(0);
}
await cmd('lovelace/config/save', { url_path: 'lovelace', config: cfg });
console.log('Lovelace ecranmural mis à jour:', patched, 'carte(s)');
ws.close();