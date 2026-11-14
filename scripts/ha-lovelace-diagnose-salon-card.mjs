// Déploie 4 variantes du Salon (une carte custom à la fois) pour isoler l'erreur de config.
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) throw new Error('API_ACCESS_TOKEN manquant');

const ENTITY = 'light.salon_lumiere';
const ICON = 'mdi:track-light';
const which = process.argv[2] || 'all';

const placeholder = (label) => ({
  type: 'markdown',
  content: `**${label}** — emplacement vide`,
  card_mod: {
    style: `ha-card { height: 120px; display: flex; align-items: center; justify-content: center; opacity: 0.55; }\n`,
  },
});

const cards = {
  compact: {
    type: 'custom:compact-light-card',
    entity: ENTITY,
    name: 'Compact',
    icon: ICON,
    height: 72,
    glow: true,
  },
  light: {
    type: 'custom:light-entity-card',
    entity: ENTITY,
    header: 'Light Entity',
    shorten_cards: true,
    brightness: true,
    color_temp: false,
    color_wheel: false,
  },
  luma: {
    type: 'custom:luma-control-card',
    title: 'Luma',
    theme_mode: 'auto',
    show_eyebrow: false,
    show_title: false,
    lights: [{ entity: ENTITY, name: 'Salon', icon: ICON }],
  },
  bubble: {
    type: 'custom:bubble-card',
    card_type: 'button',
    button_type: 'slider',
    entity: ENTITY,
    name: 'Bubble',
    icon: ICON,
    card_layout: 'normal',
  },
};

function salonSection(activeKey) {
  const order = ['compact', 'light', 'luma', 'bubble'];
  const gridCards = order.map((k) =>
    k === activeKey ? cards[k] : placeholder(`Pas ${k}`),
  );
  return {
    type: 'grid',
    column_span: 4,
    cards: [
      { type: 'divider' },
      {
        type: 'custom:mushroom-title-card',
        title: 'Salon',
        subtitle: `Test config : seule « ${activeKey} » est réelle (haut-gauche = compact)`,
      },
      { type: 'grid', columns: 2, square: true, cards: gridCards },
    ],
  };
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

const keys = which === 'all' ? Object.keys(cards) : [which];
const url_path = 'lovelace';

for (const key of keys) {
  const cfg = await cmd('lovelace/config', { url_path, force: true });
  const viewIdx = cfg.views.findIndex((v) => v.path === 'lumieres');
  const sections = cfg.views[viewIdx].sections;
  const salonIdx = sections.findIndex((sec) =>
    sec.cards?.some((c) => c.type === 'custom:mushroom-title-card' && c.title === 'Salon'),
  );
  sections[salonIdx] = salonSection(key);
  cfg.views[viewIdx].sections = sections;
  await cmd('lovelace/config/save', { url_path, config: cfg });
  console.log('Déployé test:', key, '— recharge lumieres et note si erreur en haut-gauche');
}

ws.close();