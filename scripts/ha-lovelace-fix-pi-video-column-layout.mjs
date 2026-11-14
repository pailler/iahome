// Réordonne colonne Vidéos & son (pi) : bouton YouTube sous le champ URL · site web indigo.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) process.exit(1);

const C = {
  video: ['#e63946', '#c1121f'],
  web: ['#6366f1', '#4f46e5'],
};

const cardTint = (accent, accent2) =>
  `ha-card {\n  border-radius: 18px;\n  border-left: 5px solid ${accent};\n  background: linear-gradient(145deg, ${accent}28 0%, ${accent2}12 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px ${accent}22;\n}\n.card-header {\n  color: ${accent}; font-weight: 600; }\n`;

const activeBlinkStyle = (trackId, accent) =>
  `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\nha-card {\n  animation: mur-active-pulse 1.15s ease-in-out infinite;\n  border: 2px solid ${accent} !important;\n  box-shadow: 0 0 22px ${accent}aa;\n}\n{% endif %}\n@keyframes mur-active-pulse {\n  0%, 100% { opacity: 1; filter: brightness(1); }\n  50% { opacity: 0.92; filter: brightness(1.12); }\n}\n`;

function findVideoStack(sections) {
  for (const section of sections || []) {
    for (const card of section.cards || []) {
      if (card.type !== 'vertical-stack') continue;
      const inner = card.cards || [];
      if (inner.some((c) => c.secondary === 'Colonne 1 · YouTube' || c.primary === 'Vidéos & son'))
        return { column: card, stack: inner };
    }
  }
  return null;
}

function cardKey(c) {
  if (!c || typeof c !== 'object') return '';
  if (c.entity === 'input_text.mural_youtube_url') return 'yt-url';
  if (c.entity === 'input_boolean.mural_youtube_audio_bose') return 'yt-bose';
  if (c.entity === 'input_boolean.mural_site_web_audio_bose') return 'site-bose';
  if (c.entity === 'input_text.mural_site_web_url') return 'site-url';
  if (c.tap_action?.service === 'script.mural_afficher_youtube_lovelace') return 'yt-send';
  if (c.tap_action?.service === 'script.mural_afficher_site_web_lovelace') return 'site-send';
  if (c.primary === 'Vidéos & son') return 'banner';
  if (c.title === 'Son HDMI (mur)') return 'hdmi';
  if (c.title === 'Son Bose' || (c.entities || []).some((e) => e.entity === 'sensor.mural_bose_volume'))
    return 'bose-table';
  return '';
}

function flattenEntities(stack) {
  const ytUrl = [];
  const ytBose = [];
  const siteUrl = [];
  const siteBose = [];
  for (const c of stack) {
    if (c.type !== 'entities' || !c.entities) continue;
    for (const e of c.entities) {
      const id = typeof e === 'string' ? e : e.entity;
      if (id === 'input_text.mural_youtube_url') ytUrl.push(e);
      if (id === 'input_boolean.mural_youtube_audio_bose') ytBose.push(e);
      if (id === 'input_text.mural_site_web_url') siteUrl.push(e);
      if (id === 'input_boolean.mural_site_web_audio_bose') siteBose.push(e);
    }
  }
  return { ytUrl, ytBose, siteUrl, siteBose };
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
if (idx < 0) process.exit(1);

const found = findVideoStack(views[idx].sections);
if (!found?.stack) {
  console.error('Colonne Vidéos & son introuvable');
  process.exit(1);
}

const { ytUrl, ytBose, siteUrl, siteBose } = flattenEntities(found.stack);
if (!ytUrl.length || !siteUrl.length) {
  console.error('Helpers YouTube / site web introuvables dans la colonne');
  process.exit(1);
}

const byKey = new Map();
for (const c of found.stack) {
  const k = cardKey(c);
  if (k && !byKey.has(k)) byKey.set(k, c);
  if (k === 'hdmi' || k === 'bose-table') byKey.set(k, c);
}

const ytSend =
  byKey.get('yt-send') ||
  ({
    type: 'custom:mushroom-template-card',
    primary: 'Envoyer la vidéo sur le mur',
    secondary: 'Lance YouTube sur le Pi',
    icon: 'mdi:play-circle',
    icon_color: 'red',
    layout: 'horizontal',
    tap_action: { action: 'call-service', service: 'script.mural_afficher_youtube_lovelace' },
  });

const siteSend =
  byKey.get('site-send') ||
  ({
    type: 'custom:mushroom-template-card',
    primary: 'Afficher le site sur le mur',
    secondary: 'Plein écran sur le Raspberry Pi',
    icon: 'mdi:web',
    icon_color: 'indigo',
    layout: 'horizontal',
    tap_action: { action: 'call-service', service: 'script.mural_afficher_site_web_lovelace' },
  });

ytSend.card_mod = {
  style: cardTint(C.video[0], C.video[1]) + activeBlinkStyle('mur-youtube', C.video[0]),
};
siteSend.card_mod = {
  style: cardTint(C.web[0], C.web[1]) + activeBlinkStyle('mur-site-web', C.web[0]),
};
siteSend.icon_color = 'indigo';

const youtubeUrlCard = {
  type: 'entities',
  title: 'Lien YouTube',
  show_header_toggle: false,
  entities: ytUrl,
  card_mod: { style: cardTint(C.video[0], C.video[1]) + activeBlinkStyle('mur-youtube', C.video[0]) },
};

const youtubeBoseCard = {
  type: 'entities',
  title: 'Son vidéo',
  show_header_toggle: false,
  entities: ytBose.length ? ytBose : [{ entity: 'input_boolean.mural_youtube_audio_bose', name: 'Jouer le son sur la Bose (vidéo muette sur le mur)' }],
  card_mod: { style: cardTint(C.video[0], C.video[1]) + activeBlinkStyle('mur-youtube', C.video[0]) },
};

const siteUrlCard = {
  type: 'entities',
  title: 'Ouvrir un site web sur le mur',
  show_header_toggle: false,
  entities: siteUrl,
  card_mod: { style: cardTint(C.web[0], C.web[1]) + activeBlinkStyle('mur-site-web', C.web[0]) },
};

const siteBoseCard = {
  type: 'entities',
  title: 'Son site web',
  show_header_toggle: false,
  entities: siteBose.length
    ? siteBose
    : [
        {
          entity: 'input_boolean.mural_site_web_audio_bose',
          name: 'Jouer le son sur la Bose (site muet sur le mur)',
        },
      ],
  card_mod: { style: cardTint(C.web[0], C.web[1]) + activeBlinkStyle('mur-site-web', C.web[0]) },
};

const tail = found.stack.filter((c) => {
  const k = cardKey(c);
  return k === 'hdmi' || k === 'bose-table';
});

const banner = byKey.get('banner') || found.stack[0];
const hdmiTable =
  tail.find((c) => cardKey(c) === 'hdmi') ||
  byKey.get('hdmi') || {
    type: 'entities',
    title: 'Son HDMI (mur)',
    show_header_toggle: false,
    state_color: true,
    entities: [
      { entity: 'sensor.mural_pi_hdmi_volume', name: 'Volume actuel' },
      {
        entity: 'input_number.mural_pi_hdmi_volume',
        name: 'Régler',
        type: 'custom:slider-entity-row',
        full_row: true,
      },
      {
        type: 'button',
        name: 'Couper le son',
        icon: 'mdi:volume-off',
        icon_height: '28px',
        tap_action: {
          action: 'call-service',
          service: 'rest_command.rasp5_kiosk_set_pi_mute',
          data: { muted: true },
        },
      },
      {
        type: 'button',
        name: 'Rétablir le son',
        icon: 'mdi:volume-high',
        icon_height: '28px',
        tap_action: {
          action: 'call-service',
          service: 'rest_command.rasp5_kiosk_set_pi_mute',
          data: { muted: false },
        },
      },
    ],
    card_mod: {
      style:
        'ha-card {\n  border-radius: 18px;\n  border-left: 5px solid #2a9d8f;\n  background: linear-gradient(145deg, #2a9d8f28 0%, #1d6f6312 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px #2a9d8f22;\n}\n.card-header {\n  color: #2a9d8f;\n  font-weight: 600;\n}\n',
    },
  };

const boseTable =
  tail.find((c) => cardKey(c) === 'bose-table') ||
  byKey.get('bose-table') || {
    type: 'entities',
    title: 'Son Bose',
    show_header_toggle: false,
    state_color: true,
    entities: [
      { entity: 'sensor.mural_bose_volume', name: 'Volume Bose' },
      {
        entity: 'input_number.mural_bose_volume',
        name: 'Régler',
        type: 'custom:slider-entity-row',
        full_row: true,
      },
      { entity: 'input_select.mural_bose_media_player', name: 'Enceinte' },
    ],
    card_mod: {
      style:
        'ha-card {\n  border-radius: 18px;\n  border-left: 5px solid #7b5cff;\n  background: linear-gradient(145deg, #7b5cff28 0%, #5a3fd412 45%, var(--card-background-color) 100%);\n  box-shadow: 0 4px 14px #7b5cff22;\n}\n.card-header {\n  color: #7b5cff;\n  font-weight: 600;\n}\n',
    },
  };

// Même ordre que YouTube : URL → action → son dédié → réglages volume (colonne).
const ordered = [
  banner,
  youtubeUrlCard,
  ytSend,
  youtubeBoseCard,
  siteUrlCard,
  siteSend,
  siteBoseCard,
  hdmiTable,
  boseTable,
];

found.column.cards = ordered;
if (views[idx].type === 'sections' && views[idx].cards) {
  delete views[idx].cards;
}
await cmd('lovelace/config/save', { url_path, config: cfg });
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(views[idx], null, 2));
ws.close();
console.log('Colonne pi réordonnée:', ordered.map((c) => c.title || c.primary).join(' → '));