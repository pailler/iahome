// Carte « Météo locale » (RainViewer 1 h) — colonne météo ecranmural + vue panel plein écran.
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant (.env.home-assistant)');
  process.exit(1);
}

const MUR_VIEW = 'mur-carte-meteo-locale';
const METEO_TITLE = 'Météo locale';
const VO_URL = 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=';
/** Cadrage Île-de-France (Paris + proche banlieue) — Leaflet ~9 vs ~6 grande région. */
const IDF_ZOOM_LEVEL = 9;
const IDF_CENTER_LAT = 48.8566;
const IDF_CENTER_LON = 2.3522;

const POINTER_STYLE = `.leaflet-container, #map, .map-container, canvas {
  touch-action: none !important;
}
`;

const COLUMN_RADAR_STYLE = `ha-card {
  min-height: min(72vh, 920px);
  margin: 4px 0 8px;
}
ha-card #map,
ha-card .map-container {
  min-height: min(64vh, 820px) !important;
}
${POINTER_STYLE}`;

function walk(cards, fn) {
  for (const c of cards || []) {
    if (!c || typeof c !== 'object') continue;
    fn(c);
    walk(c.cards, fn);
    if (Array.isArray(c.sections)) {
      for (const s of c.sections) walk(s.cards, fn);
    }
  }
}

function collectRadarCards(root, out) {
  walk(root.cards, (c) => {
    if (c.type === 'custom:weather-radar-card') out.push(c);
  });
  for (const sec of root.sections || []) {
    for (const col of sec.cards || []) collectRadarCards(col, out);
  }
}

function applyVoyagerRaster(card, key) {
  if (!key) return;
  card.map_style = 'Custom';
  card.custom_tile_url = `${VO_URL}${key}`;
  card.custom_tile_attribution = '© CARTO © OpenStreetMap contributors | Radar: RainViewer';
  card.custom_tile_theme = 'light';
}

function panelClone(source) {
  const base = JSON.parse(JSON.stringify(source));
  base.card_mod = {
    style: `ha-card {
  height: calc(100vh - 48px);
  margin: 0;
  border: none;
  box-shadow: none;
}
ha-card #map,
ha-card .map-container {
  min-height: calc(100vh - 80px) !important;
}
${POINTER_STYLE}`,
  };
  return base;
}

function columnClone(source) {
  const base = JSON.parse(JSON.stringify(source));
  base.card_mod = base.card_mod || {};
  base.card_mod.style = COLUMN_RADAR_STYLE;
  return base;
}

function applyIdfMapView(card) {
  card.zoom_level = IDF_ZOOM_LEVEL;
  card.center_latitude = IDF_CENTER_LAT;
  card.center_longitude = IDF_CENTER_LON;
  return card;
}

function buildMeteoLocaleCard(source) {
  const card = JSON.parse(JSON.stringify(source));
  card.card_title = METEO_TITLE;
  card.past_minutes = 60;
  card.data_source = card.data_source || 'RainViewer-Original';
  applyIdfMapView(card);
  card.show_playback = card.show_playback ?? true;
  card.show_range = card.show_range ?? true;
  card.show_zoom = card.show_zoom ?? true;
  card.show_scale = card.show_scale ?? true;
  card.show_recenter = card.show_recenter ?? true;
  card.square_map = card.square_map ?? false;
  card.static_map = card.static_map ?? false;
  card.show_marker = card.show_marker ?? true;
  if (card.carto_api_key) applyVoyagerRaster(card, card.carto_api_key);
  return card;
}

function isMeteoLocaleCard(c) {
  return (
    c?.type === 'custom:weather-radar-card' &&
    (c.card_title === METEO_TITLE || /météo locale/i.test(String(c.card_title || '')))
  );
}

function findTemplateRadar(views, ecran) {
  const fromEcran = [];
  collectRadarCards(ecran, fromEcran);
  const rain = fromEcran.find((c) => String(c.data_source || '').includes('RainViewer'));
  if (rain) return rain;

  for (const path of ['mur-carte-rainviewer', 'mur-carte-couverture-nuageuse', MUR_VIEW]) {
    const v = views.find((x) => x.path === path);
    if (!v) continue;
    const tmp = [];
    collectRadarCards(v, tmp);
    const hit = tmp.find((c) => String(c.data_source || '').includes('RainViewer')) || tmp[0];
    if (hit) return hit;
  }
  return fromEcran[0] || null;
}

function getMeteoColumnStack(view) {
  for (const sec of view.sections || []) {
    for (const col of sec.cards || []) {
      if (col.type !== 'vertical-stack') continue;
      const blob = JSON.stringify(col);
      if (/METEO|météo|weather\.|meteofrance|le_chesnay|banner-card/i.test(blob)) {
        return col;
      }
    }
  }
  const sec0 = (view.sections || [])[0];
  return (sec0?.cards || []).find((c) => c.type === 'vertical-stack') || null;
}

function upsertMeteoColumnCard(stack, card) {
  const cards = stack.cards || (stack.cards = []);
  const idx = cards.findIndex(isMeteoLocaleCard);
  const next = columnClone(card);
  if (idx >= 0) {
    cards[idx] = next;
    return 'updated_column_card';
  }
  const insertAt = cards.findIndex(
    (c) => c.type === 'custom:banner-card' || /banner/i.test(String(c.heading || c.primary || '')),
  );
  if (insertAt >= 0) cards.splice(insertAt + 1, 0, next);
  else cards.unshift(next);
  return 'inserted_column_card';
}

function murNavMushroom(path, trackId) {
  const accent = '#0ea5e9';
  const accent2 = '#0369a1';
  return {
    type: 'custom:mushroom-template-card',
    primary: `${METEO_TITLE} (plein écran)`,
    secondary: 'Radar RainViewer · historique 1 h',
    icon: 'mdi:weather-pouring',
    icon_color: accent,
    layout: 'horizontal',
    tap_action: {
      action: 'call-service',
      service: 'script.mural_naviguer_mur',
      data: { path: `/lovelace/${path}`, ecran_id: trackId },
    },
    card_mod: {
      style:
        `ha-card {\n  border-radius: 18px;\n  border-left: 5px solid ${accent};\n` +
        `  background: linear-gradient(145deg, ${accent}28 0%, ${accent2}12 45%, var(--card-background-color) 100%);\n` +
        `  box-shadow: 0 4px 14px ${accent}22;\n}\n`,
    },
  };
}

function upsertPiMurButton(cfg, path, trackId) {
  const pi = (cfg.views || []).find((v) => v.path === 'pi');
  if (!pi) return 'no_pi_view';
  const navCard = murNavMushroom(path, trackId);
  const key = `/${path}`;
  let touched = false;
  walk(pi.cards, (c) => {
    if (c.tap_action?.service === 'script.mural_naviguer_mur' && c.tap_action?.data?.path === key) {
      c.primary = navCard.primary;
      c.secondary = navCard.secondary;
      touched = true;
    }
  });
  for (const sec of pi.sections || []) {
    for (const col of sec.cards || []) {
      walk(col.cards, (c) => {
        if (c.tap_action?.service === 'script.mural_naviguer_mur' && c.tap_action?.data?.path === key) {
          c.primary = navCard.primary;
          c.secondary = navCard.secondary;
          touched = true;
        }
      });
      const stacks = (col.cards || []).filter((c) => c.type === 'vertical-stack');
      for (const st of stacks) {
        const blob = JSON.stringify(st);
        if (!/Pluie|prévisions|rain|windy/i.test(blob)) continue;
        const cards = st.cards || (st.cards = []);
        const i = cards.findIndex(
          (c) => c.tap_action?.data?.path === key || c.primary === navCard.primary,
        );
        if (i >= 0) {
          cards[i] = navCard;
          touched = true;
        } else {
          cards.splice(1, 0, navCard);
          touched = true;
        }
      }
    }
  }
  return touched ? 'pi_button_ok' : 'pi_button_missing_group';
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
const views = cfg.views || [];
const ecranIdx = views.findIndex((v) => v.path === 'ecranmural');
if (ecranIdx < 0) {
  console.error('Vue ecranmural introuvable');
  process.exit(1);
}
const ecran = views[ecranIdx];
const template = findTemplateRadar(views, ecran);
if (!template) {
  console.error('Carte weather-radar RainViewer introuvable (ecranmural ou mur-carte-*)');
  process.exit(1);
}

const localeCard = buildMeteoLocaleCard(template);
const stack = getMeteoColumnStack(ecran);
if (!stack) {
  console.error('Colonne météo (vertical-stack) introuvable sur ecranmural');
  process.exit(1);
}

const columnAction = upsertMeteoColumnCard(stack, localeCard);
views[ecranIdx] = ecran;

const panelCard = panelClone(localeCard);
const viewIdx = views.findIndex((v) => v.path === MUR_VIEW);
const panelView = {
  title: `Mur — ${METEO_TITLE}`,
  path: MUR_VIEW,
  icon: 'mdi:map',
  theme: 'noctis',
  subview: true,
  type: 'panel',
  cards: [panelCard],
};
if (viewIdx < 0) views.push(panelView);
else views[viewIdx] = panelView;

const piAction = upsertPiMurButton({ views }, MUR_VIEW, MUR_VIEW);

cfg.views = views;
await cmd('lovelace/config/save', { url_path: 'lovelace', config: cfg });

const excerpt = {
  type: panelCard.type,
  card_title: panelCard.card_title,
  data_source: panelCard.data_source,
  past_minutes: panelCard.past_minutes,
  map_style: panelCard.map_style,
  zoom_level: panelCard.zoom_level,
  center_latitude: panelCard.center_latitude,
  center_longitude: panelCard.center_longitude,
};
writeFileSync('scripts/.meteo-locale-excerpt.json', JSON.stringify(excerpt, null, 2));

console.log(
  JSON.stringify(
    {
      column: columnAction,
      panel_view: MUR_VIEW,
      pi: piAction,
      path_ecranmural: '/lovelace/ecranmural',
      path_fullscreen: `/lovelace/${MUR_VIEW}`,
    },
    null,
    2,
  ),
);
ws.close();