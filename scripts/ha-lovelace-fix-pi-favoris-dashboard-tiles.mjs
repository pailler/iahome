// Tuiles dashboard (réf. lovelace-button-style-reference) — 3 favoris en haut de /lovelace/pi.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const HA_SHARE = process.env.HA_CONFIG_SHARE || '\\\\192.168.1.51\\config';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant (.env.home-assistant)');
  process.exit(1);
}

/** Tuiles modérées ~4:3, 3 colonnes (pas hero géantes). */
const TILE = {
  aspectRatio: '4 / 3',
  minHeight: '96px',
  maxHeight: '132px',
  iconSizePx: 76,
  radius: '14px',
  padTop: '12px',
  padLeft: '14px',
};

/** Couleurs vives + diagonale deux tons (135deg, stop net à 50%). */
const PALETTE = {
  ecranmural: {
    light: '#5cb85c',
    dark: '#3d8b3d',
    accent: '#22c55e',
  },
  'mur-carte-nas-diaporama': {
    light: '#e84393',
    dark: '#b83280',
    accent: '#ec4899',
  },
  'mur-carte-meteo-locale': {
    light: '#3498db',
    dark: '#2471a3',
    accent: '#0ea5e9',
  },
};

const FAVORI_IDS = Object.keys(PALETTE);

const activeBlinkStyle = (trackId, accent) =>
  `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\n` +
  `ha-card {\n` +
  `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  outline: 2px solid #ffffff !important;\n` +
  `  outline-offset: 2px;\n` +
  `  box-shadow: 0 0 22px ${accent}cc, 0 6px 16px rgba(0,0,0,0.22);\n` +
  `}\n` +
  `{% endif %}\n` +
  `@keyframes mur-active-pulse {\n` +
  `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
  `  50% { opacity: 0.94; filter: brightness(1.08); }\n` +
  `}\n`;

const dashboardTileStyle = (trackId, light, dark, accent) =>
  `ha-card {\n` +
  `  position: relative;\n` +
  `  border-radius: ${TILE.radius};\n` +
  `  background: linear-gradient(135deg, ${light} 0%, ${light} 50%, ${dark} 50%, ${dark} 100%) !important;\n` +
  `  border: none;\n` +
  `  box-shadow: 0 4px 14px rgba(0,0,0,0.18);\n` +
  `  aspect-ratio: ${TILE.aspectRatio};\n` +
  `  min-height: ${TILE.minHeight};\n` +
  `  max-height: ${TILE.maxHeight};\n` +
  `  height: auto;\n` +
  `  width: 100%;\n` +
  `  max-width: 100%;\n` +
  `  padding: 0;\n` +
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
  `  position: relative;\n` +
  `}\n` +
  `mushroom-state-info {\n` +
  `  --primary-text-color: #ffffff;\n` +
  `  --secondary-text-color: rgba(255,255,255,0.88);\n` +
  `  --icon-color: #ffffff !important;\n` +
  `  --icon-size: ${TILE.iconSizePx}px !important;\n` +
  `  --icon-symbol-size: ${TILE.iconSizePx}px !important;\n` +
  `  position: relative !important;\n` +
  `  display: flex !important;\n` +
  `  flex-direction: column-reverse !important;\n` +
  `  align-items: flex-start !important;\n` +
  `  justify-content: flex-start !important;\n` +
  `  text-align: left !important;\n` +
  `  width: 100% !important;\n` +
  `  height: 100% !important;\n` +
  `  min-height: ${TILE.minHeight};\n` +
  `  min-width: 0 !important;\n` +
  `  box-sizing: border-box;\n` +
  `  overflow: hidden;\n` +
  `  padding: ${TILE.padTop} ${TILE.padLeft} 10px;\n` +
  `  gap: 0 !important;\n` +
  `}\n` +
  `mushroom-shape-icon {\n` +
  `  order: 1 !important;\n` +
  `  flex: 0 0 auto !important;\n` +
  `  align-self: flex-end !important;\n` +
  `  position: absolute !important;\n` +
  `  right: -6px !important;\n` +
  `  bottom: -10px !important;\n` +
  `  top: auto !important;\n` +
  `  left: auto !important;\n` +
  `  --icon-size: ${TILE.iconSizePx}px !important;\n` +
  `  --icon-symbol-size: ${TILE.iconSizePx}px !important;\n` +
  `  --shape-color: transparent !important;\n` +
  `  --shape-opacity: 0 !important;\n` +
  `  opacity: 0.26;\n` +
  `  margin: 0 !important;\n` +
  `  padding: 0 !important;\n` +
  `  pointer-events: none;\n` +
  `}\n` +
  `mushroom-shape-icon .shape {\n` +
  `  display: none !important;\n` +
  `}\n` +
  `mushroom-shape-icon ha-icon {\n` +
  `  --mdc-icon-size: ${TILE.iconSizePx}px !important;\n` +
  `  width: ${TILE.iconSizePx}px !important;\n` +
  `  height: ${TILE.iconSizePx}px !important;\n` +
  `  color: #ffffff !important;\n` +
  `}\n` +
  `mushroom-shape-icon ha-icon svg {\n` +
  `  width: ${TILE.iconSizePx}px !important;\n` +
  `  height: ${TILE.iconSizePx}px !important;\n` +
  `}\n` +
  `.container,\n` +
  `mushroom-state-info .info {\n` +
  `  position: relative !important;\n` +
  `  order: 2 !important;\n` +
  `  align-self: flex-start !important;\n` +
  `  flex: 0 0 auto !important;\n` +
  `  flex-direction: column !important;\n` +
  `  align-items: flex-start !important;\n` +
  `  justify-content: flex-start !important;\n` +
  `  text-align: left !important;\n` +
  `  width: 100% !important;\n` +
  `  max-width: 64% !important;\n` +
  `  min-width: 0 !important;\n` +
  `  margin: 0 !important;\n` +
  `  overflow: hidden;\n` +
  `  gap: 2px !important;\n` +
  `  padding: 0 !important;\n` +
  `  z-index: 2;\n` +
  `}\n` +
  `.primary,\n` +
  `mushroom-state-info .primary {\n` +
  `  font-weight: 700 !important;\n` +
  `  font-size: 0.9em !important;\n` +
  `  line-height: 1.18 !important;\n` +
  `  color: #ffffff !important;\n` +
  `  text-align: left !important;\n` +
  `  align-self: flex-start !important;\n` +
  `  width: 100% !important;\n` +
  `  white-space: normal !important;\n` +
  `  overflow-wrap: anywhere;\n` +
  `  word-break: break-word;\n` +
  `  max-width: 100% !important;\n` +
  `  margin: 0 !important;\n` +
  `  display: block;\n` +
  `  overflow: hidden;\n` +
  `  text-overflow: ellipsis;\n` +
  `}\n` +
  `.secondary,\n` +
  `mushroom-state-info .secondary {\n` +
  `  font-size: 0.65em !important;\n` +
  `  font-weight: 500 !important;\n` +
  `  color: rgba(255,255,255,0.9) !important;\n` +
  `  text-align: left !important;\n` +
  `  align-self: flex-start !important;\n` +
  `  width: 100% !important;\n` +
  `  line-height: 1.12 !important;\n` +
  `  overflow-wrap: anywhere;\n` +
  `  word-break: break-word;\n` +
  `  max-width: 100% !important;\n` +
  `  margin: 0 !important;\n` +
  `  display: block;\n` +
  `  overflow: hidden;\n` +
  `  text-overflow: ellipsis;\n` +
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
  const { primary, secondary, icon, tap_action } = card;
  const patched = { primary, secondary, icon, tap_action };
  delete patched.grid_options;
  return {
    ...patched,
    type: 'custom:mushroom-template-card',
    layout: 'vertical',
    icon_size: TILE.iconSizePx,
    icon_color: 'white',
    color: 'white',
    features_position: 'bottom',
    card_mod: {
      style: dashboardTileStyle(eid, pal.light, pal.dark, pal.accent),
    },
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
  header.square = false;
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

function backupLovelaceStorage() {
  const src = `${HA_SHARE}\\.storage\\lovelace.lovelace`;
  if (!existsSync(src)) {
    console.warn('Backup SMB ignoré — fichier introuvable:', src);
    return null;
  }
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\..+/, '')
    .replace('T', '-');
  const dest = `${HA_SHARE}\\.storage\\lovelace.lovelace.bak-pi-favoris-${stamp}`;
  copyFileSync(src, dest);
  console.log('Backup SMB:', dest);
  return dest;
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

backupLovelaceStorage();

const cfgBefore = await cmd('lovelace/config', { url_path: 'lovelace', force: true });
writeFileSync(
  'scripts/.pi-view-favoris-backup.json',
  JSON.stringify(cfgBefore.views?.find((v) => v.path === 'pi'), null, 2),
);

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
writeFileSync('scripts/.pi-view-dashboard-tiles.json', JSON.stringify(view, null, 2));
console.log('Pi favoris dashboard OK:', favoris?.join(' · '));
console.log('Ouvrir', `${HA_URL}/lovelace/pi`);
ws.close();