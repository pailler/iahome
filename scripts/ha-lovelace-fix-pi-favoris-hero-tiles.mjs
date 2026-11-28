// Hero row — 3 favoris en haut de /lovelace/pi (tuiles type ecranmural, labels conservés).
import { readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant (.env.home-assistant)');
  process.exit(1);
}

/** Tuiles type ecranmural : un peu plus hautes, grande icône (~45 % hauteur). */
const HERO = {
  aspectRatio: '4 / 5',
  minHeight: '168px',
  iconSizePx: 92,
  iconZonePct: '46%',
  radius: '18px',
  pad: '6px 8px 8px',
};

/** Couleurs pastel inspirées ecranmural (Caméras / Météo / accent maison). */
const PALETTE = {
  ecranmural: { bg: '#b8d4a8', text: '#1e3320', accent: '#22c55e', accent2: '#15803d' },
  'mur-carte-nas-diaporama': { bg: '#f2b8d4', text: '#4a1534', accent: '#ec4899', accent2: '#9d174d' },
  'mur-carte-meteo-locale': { bg: '#b8daf5', text: '#0c3d5c', accent: '#0ea5e9', accent2: '#0369a1' },
};

const FAVORI_IDS = Object.keys(PALETTE);

const activeBlinkStyle = (trackId, accent) =>
  `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\n` +
  `ha-card {\n` +
  `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  border: 2px solid ${accent} !important;\n` +
  `  box-shadow: 0 0 22px ${accent}aa, 0 6px 16px rgba(0,0,0,0.18);\n` +
  `}\n` +
  `{% endif %}\n` +
  `@keyframes mur-active-pulse {\n` +
  `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
  `  50% { opacity: 0.93; filter: brightness(1.06); }\n` +
  `}\n`;

const heroTileStyle = (trackId, bg, text, accent) =>
  `ha-card {\n` +
  `  border-radius: ${HERO.radius};\n` +
  `  background: ${bg} !important;\n` +
  `  border: none;\n` +
  `  box-shadow: 0 4px 12px rgba(0,0,0,0.12);\n` +
  `  aspect-ratio: ${HERO.aspectRatio};\n` +
  `  min-height: ${HERO.minHeight};\n` +
  `  height: auto;\n` +
  `  width: 100%;\n` +
  `  max-width: 100%;\n` +
  `  padding: ${HERO.pad};\n` +
  `  overflow: hidden;\n` +
  `  box-sizing: border-box;\n` +
  `  transition: transform 0.12s ease, box-shadow 0.12s ease;\n` +
  `}\n` +
  `ha-card:active {\n` +
  `  transform: scale(0.98);\n` +
  `}\n` +
  `:host {\n` +
  `  min-width: 0 !important;\n` +
  `  width: 100% !important;\n` +
  `  display: block !important;\n` +
  `}\n` +
  `mushroom-card {\n` +
  `  height: 100%;\n` +
  `  width: 100%;\n` +
  `  min-width: 0;\n` +
  `}\n` +
  `mushroom-state-info {\n` +
  `  --primary-text-color: ${text};\n` +
  `  --secondary-text-color: ${text}bb;\n` +
  `  --icon-color: ${text} !important;\n` +
  `  --icon-size: ${HERO.iconSizePx}px !important;\n` +
  `  --icon-symbol-size: ${HERO.iconSizePx}px !important;\n` +
  `  display: grid !important;\n` +
  `  grid-template-rows: minmax(${HERO.iconSizePx}px, ${HERO.iconZonePct}) auto !important;\n` +
  `  grid-template-columns: 1fr !important;\n` +
  `  align-items: center !important;\n` +
  `  justify-items: center !important;\n` +
  `  width: 100% !important;\n` +
  `  height: 100% !important;\n` +
  `  min-width: 0 !important;\n` +
  `  box-sizing: border-box;\n` +
  `  overflow: hidden;\n` +
  `  gap: 2px;\n` +
  `  padding: 0;\n` +
  `}\n` +
  `mushroom-shape-icon {\n` +
  `  --icon-size: ${HERO.iconSizePx}px !important;\n` +
  `  --icon-symbol-size: ${HERO.iconSizePx}px !important;\n` +
  `  --shape-color: transparent !important;\n` +
  `  --shape-opacity: 0 !important;\n` +
  `  grid-row: 1;\n` +
  `  width: 100% !important;\n` +
  `  height: 100% !important;\n` +
  `  max-height: ${HERO.iconZonePct};\n` +
  `  display: flex !important;\n` +
  `  align-items: center !important;\n` +
  `  justify-content: center !important;\n` +
  `  margin: 0 !important;\n` +
  `  padding: 0 !important;\n` +
  `}\n` +
  `mushroom-shape-icon .shape {\n` +
  `  display: none !important;\n` +
  `}\n` +
  `mushroom-shape-icon ha-icon {\n` +
  `  --mdc-icon-size: ${HERO.iconSizePx}px !important;\n` +
  `  width: ${HERO.iconSizePx}px !important;\n` +
  `  height: ${HERO.iconSizePx}px !important;\n` +
  `  margin: 0 auto !important;\n` +
  `}\n` +
  `mushroom-shape-icon ha-icon svg {\n` +
  `  width: ${HERO.iconSizePx}px !important;\n` +
  `  height: ${HERO.iconSizePx}px !important;\n` +
  `}\n` +
  `.container,\n` +
  `mushroom-state-info .info {\n` +
  `  grid-row: 2;\n` +
  `  flex-direction: column !important;\n` +
  `  align-items: center !important;\n` +
  `  justify-content: flex-start !important;\n` +
  `  text-align: center !important;\n` +
  `  width: 100% !important;\n` +
  `  max-width: 100% !important;\n` +
  `  min-width: 0 !important;\n` +
  `  flex: 0 0 auto;\n` +
  `  overflow: hidden;\n` +
  `  gap: 1px !important;\n` +
  `  padding-top: 2px;\n` +
  `}\n` +
  `.primary {\n` +
  `  font-weight: 700 !important;\n` +
  `  font-size: 0.78em !important;\n` +
  `  line-height: 1.18 !important;\n` +
  `  text-align: center !important;\n` +
  `  white-space: normal !important;\n` +
  `  overflow-wrap: anywhere;\n` +
  `  word-break: break-word;\n` +
  `  max-width: 100% !important;\n` +
  `  display: -webkit-box;\n` +
  `  -webkit-line-clamp: 3;\n` +
  `  -webkit-box-orient: vertical;\n` +
  `  overflow: hidden;\n` +
  `}\n` +
  `.secondary {\n` +
  `  font-size: 0.62em !important;\n` +
  `  text-align: center !important;\n` +
  `  line-height: 1.12 !important;\n` +
  `  opacity: 0.9;\n` +
  `  overflow-wrap: anywhere;\n` +
  `  word-break: break-word;\n` +
  `  max-width: 100% !important;\n` +
  `  display: -webkit-box;\n` +
  `  -webkit-line-clamp: 2;\n` +
  `  -webkit-box-orient: vertical;\n` +
  `  overflow: hidden;\n` +
  `}\n` +
  activeBlinkStyle(trackId, accent);

function isPiFavori(card) {
  if (card?.type !== 'custom:mushroom-template-card') return false;
  if (card.tap_action?.service !== 'script.mural_naviguer_mur') return false;
  const eid = card.tap_action?.data?.ecran_id;
  return FAVORI_IDS.includes(eid);
}

function patchFavoriCard(card) {
  const eid = card.tap_action.data.ecran_id;
  const pal = PALETTE[eid];
  if (!pal) return card;
  const next = { ...card };
  delete next.icon_color;
  const patched = { ...next };
  delete patched.grid_options;
  return {
    ...patched,
    layout: 'vertical',
    icon_size: HERO.iconSizePx,
    icon_color: pal.text,
    color: pal.text,
    features_position: 'bottom',
    card_mod: { style: heroTileStyle(eid, pal.bg, pal.text, pal.accent) },
  };
}

function patchPiView(view) {
  const sections = view.sections || [];
  const header = sections.find(
    (s) => s.column_span === 4 || (s.cards || []).some((c) => isPiFavori(c)),
  );
  if (!header) return { view, changed: false, reason: 'header_section_missing' };

  const favoris = (header.cards || []).filter(isPiFavori);
  if (favoris.length < 3) {
    return { view, changed: false, reason: `favoris_count_${favoris.length}` };
  }

  const order = ['ecranmural', 'mur-carte-nas-diaporama', 'mur-carte-meteo-locale'];
  const byId = new Map(favoris.map((c) => [c.tap_action.data.ecran_id, c]));
  const ordered = order.map((id) => byId.get(id)).filter(Boolean);
  if (ordered.length < 3) {
    return { view, changed: false, reason: 'favoris_incomplete' };
  }

  header.type = 'grid';
  header.column_span = 4;
  header.columns = 3;
  header.square = true;
  header.cards = ordered.map(patchFavoriCard);
  header.card_mod = {
    style:
      ':host {\n' +
      '  width: 100%;\n' +
      '}\n' +
      'hui-grid-card {\n' +
      '  --grid-card-gap: 8px;\n' +
      '  width: 100%;\n' +
      '}\n' +
      'hui-grid-card > * {\n' +
      '  min-width: 0 !important;\n' +
      '  max-width: 100% !important;\n' +
      '}\n',
  };

  view.sections = sections;
  return { view, changed: true, favoris: ordered.map((c) => c.primary) };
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

const cfgBefore = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
writeFileSync('scripts/.pi-view-favoris-backup.json', JSON.stringify(cfgBefore.views?.find((v) => v.path === 'pi'), null, 2));

const views = cfgBefore.views || [];
const idx = views.findIndex((v) => v.path === 'pi');
if (idx < 0) {
  console.error('Vue pi introuvable');
  process.exit(1);
}

const { view, changed, reason, favoris } = patchPiView(structuredClone(views[idx]));
if (!changed) {
  console.error('Aucun changement:', reason);
  process.exit(1);
}

views[idx] = view;
await cmd('lovelace/config/save', { url_path: 'lovelace', config: { ...cfgBefore, views } });
writeFileSync('scripts/.pi-view-floorplan-verify.json', JSON.stringify(view, null, 2));
console.log('Pi favoris hero OK:', favoris?.join(' · '));
console.log('Ouvrir', `${HA_URL}/lovelace/pi`);
ws.close();