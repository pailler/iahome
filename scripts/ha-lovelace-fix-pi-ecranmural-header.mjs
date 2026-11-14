// En-tête /lovelace/pi : bouton ecranmural à la place de la bannière verte · sans carte « Affiché sur le mur ».
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const C = { header: ['#22c55e', '#15803d'], screen: ['#0ea5e9', '#0369a1'] };

const cardTint = (accent, accent2) =>
  `ha-card {\n` +
  `  border-radius: 20px;\n` +
  `  border-left: 5px solid ${accent};\n` +
  `  background: linear-gradient(135deg, ${accent} 0%, ${accent2} 100%);\n` +
  `  color: white;\n` +
  `  box-shadow: 0 8px 24px ${accent}44;\n` +
  `}\n` +
  `mushroom-state-info {\n` +
  `  --icon-color: white !important;\n` +
  `  --primary-text-color: white;\n` +
  `  --secondary-text-color: rgba(255,255,255,0.9);\n` +
  `}\n`;

const activeBlink = (trackId, accent) =>
  `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\n` +
  `ha-card {\n` +
  `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  border: 3px solid white !important;\n` +
  `  box-shadow: 0 0 28px ${accent}cc, 0 0 0 4px white44;\n` +
  `}\n` +
  `{% endif %}\n` +
  `@keyframes mur-active-pulse {\n` +
  `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
  `  50% { opacity: 0.94; filter: brightness(1.08); }\n` +
  `}\n`;

const ecranmuralHeaderBtn = () => ({
  type: 'custom:mushroom-template-card',
  primary: 'Accueil mur (ecranmural)',
  secondary: 'Piloter le mur — Raspberry Pi 5',
  icon: 'mdi:view-dashboard',
  icon_color: 'white',
  layout: 'horizontal',
  tap_action: {
    action: 'call-service',
    service: 'script.mural_naviguer_mur',
    data: { path: '/lovelace/ecranmural', ecran_id: 'ecranmural' },
  },
  card_mod: {
    style: cardTint(C.header[0], C.header[1]) + activeBlink('ecranmural', C.header[0]),
  },
});

const isAfficheMurCard = (c) =>
  c?.entity === 'input_text.mural_ecran_actif' ||
  (typeof c?.primary === 'string' && c.primary.includes('Affiché sur le mur')) ||
  (c?.picture || c?.image || c?.camera_image);

const isGreenBanner = (c) =>
  c?.type === 'custom:mushroom-template-card' &&
  (c.primary === 'Piloter le mur (Raspberry Pi)' ||
    (c.card_mod?.style && String(c.card_mod.style).includes(C.header[0])));

const isEcranmuralNav = (c) => {
  const tid =
    c?.tap_action?.data?.ecran_id ||
    (c?.tap_action?.data && typeof c.tap_action.data === 'object' ? c.tap_action.data.ecran_id : null);
  if (tid === 'ecranmural') return true;
  const p = c?.primary || '';
  return (
    p.includes('ecranmural') ||
    p === 'Revenir à l’accueil mur' ||
    p === "Revenir à l'accueil mur" ||
    p === 'Accueil mur (ecranmural)'
  );
};

function patchPiView(view) {
  const sections = view.sections || [];
  const header = sections.find((s) => s.column_span === 4 || (s.cards || []).some(isGreenBanner));
  if (header) {
    const cards = (header.cards || []).filter((c) => !isAfficheMurCard(c) && !isGreenBanner(c) && !isEcranmuralNav(c));
    header.cards = [ecranmuralHeaderBtn(), ...cards.filter((c) => c !== ecranmuralHeaderBtn())];
    if (header.cards.length === 1) header.column_span = header.column_span || 4;
  } else if (sections[0]) {
    sections[0].cards = [ecranmuralHeaderBtn()];
    sections[0].column_span = 4;
  }

  for (const section of sections) {
    for (const col of section.cards || []) {
      if (col.type !== 'vertical-stack') continue;
      const inner = col.cards || [];
      col.cards = inner.filter((c) => !isEcranmuralNav(c));
    }
  }
  view.sections = sections;
  return view;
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

views[idx] = patchPiView(views[idx]);
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
console.log('Pi : en-tête ecranmural OK · carte Affiché sur le mur retirée · doublons colonnes retirés');
ws.close();