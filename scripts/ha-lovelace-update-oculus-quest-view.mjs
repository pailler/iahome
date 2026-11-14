// Vue Lovelace oculus-quest2 : jauges + Mushroom, thème VR (API storage).
import { readFileSync } from 'node:fs';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
if (!token) {
  console.error('API_ACCESS_TOKEN manquant');
  process.exit(1);
}

const THEME = 'oculus-quest-vr';

const C = {
  battery: ['#22c55e', '#15803d'],
  network: ['#0ea5e9', '#0369a1'],
  system: ['#8b5cf6', '#6d28d9'],
  audio: ['#f59e0b', '#d97706'],
  diag: ['#64748b', '#334155'],
};

const cardTint = (accent, accent2) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 18px;\n` +
    `  border-left: 6px solid ${accent};\n` +
    `  background: linear-gradient(145deg, ${accent}28 0%, ${accent2 || accent}14 38%, rgba(15,23,42,0.88) 100%);\n` +
    `  backdrop-filter: blur(6px);\n` +
    `  box-shadow: 0 4px 20px ${accent}22;\n` +
    `  font-size: 1.05rem;\n` +
    `}\n`,
});

const QUEST_WATERMARK = '/local/quest3-watermark.jpg';

/** Filigrane Quest 3 sur toute la vue (opacité HA, cartes au-dessus). */
const viewWatermarkBackground = {
  image: QUEST_WATERMARK,
  opacity: 32,
  alignment: 'center',
  size: 'contain',
  repeat: 'no-repeat',
  attachment: 'fixed',
};

const sectionBanner = (primary, secondary, icon, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary,
  secondary,
  icon,
  icon_color: 'white',
  layout: 'horizontal',
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 20px;\n` +
      `  background: linear-gradient(135deg, ${accent} 0%, ${accent2} 100%);\n` +
      `  color: white;\n` +
      `}\n` +
      `mushroom-state-info {\n` +
      `  --icon-color: white !important;\n` +
      `  --primary-text-color: white;\n` +
      `  --secondary-text-color: rgba(255,255,255,0.88);\n` +
      `}\n`,
  },
});

const mushEntity = (entity, name, icon, iconColor, accent, accent2) => ({
  type: 'custom:mushroom-entity-card',
  entity,
  name,
  icon,
  icon_color: iconColor,
  layout: 'horizontal',
  fill_container: true,
  tap_action: { action: 'more-info' },
  card_mod: cardTint(accent, accent2),
});

const mushTemplate = ({ entity, primary, secondary, icon, iconColor, accent, accent2 }) => ({
  type: 'custom:mushroom-template-card',
  entity,
  primary,
  secondary,
  icon,
  icon_color: iconColor,
  layout: 'horizontal',
  fill_container: true,
  tap_action: entity ? { action: 'more-info' } : undefined,
  card_mod: cardTint(accent, accent2),
});

const gaugeCard = (entity, name, max, accent, accent2) => ({
  type: 'gauge',
  entity,
  name,
  min: 0,
  max: max ?? 100,
  needle: true,
  severity: { green: (max ?? 100) * 0.55, yellow: (max ?? 100) * 0.25, red: 0 },
  card_mod: cardTint(accent, accent2),
});

const zoneStack = (accent, accent2, cards) => ({
  type: 'vertical-stack',
  card_mod: cardTint(accent, accent2),
  cards,
});

const batteryCol = zoneStack(C.battery[0], C.battery[1], [
  sectionBanner('Batterie', 'Charge & économie d’énergie', 'mdi:battery-high', C.battery[0], C.battery[1]),
  gaugeCard('sensor.quest_battery_level', 'Niveau batterie %', 100, C.battery[0], C.battery[1]),
  mushEntity('binary_sensor.quest_is_charging', 'En charge', 'mdi:power-plug', 'green', C.battery[0], C.battery[1]),
  mushTemplate({
    entity: 'sensor.quest_battery_state',
    primary: 'État batterie',
    secondary: '{{ states(entity) }}',
    icon: 'mdi:battery-sync',
    iconColor: 'light-green',
    accent: C.battery[0],
    accent2: C.battery[1],
  }),
  mushEntity('sensor.quest_battery_health', 'Santé batterie', 'mdi:heart-pulse', 'green', C.battery[0], C.battery[1]),
  mushEntity('binary_sensor.quest_power_save', 'Économie d’énergie', 'mdi:leaf', 'green', C.battery[0], C.battery[1]),
  mushEntity('binary_sensor.quest_doze_mode', 'Mode veille', 'mdi:sleep', 'grey', C.battery[0], C.battery[1]),
]);

const networkCol = zoneStack(C.network[0], C.network[1], [
  sectionBanner('Réseau', 'Wi‑Fi, IP, Bluetooth', 'mdi:wifi', C.network[0], C.network[1]),
  mushTemplate({
    entity: 'sensor.quest_wifi_signal_strength',
    primary: 'Signal Wi‑Fi',
    secondary: '{{ states(entity) }}',
    icon: 'mdi:wifi-strength-4',
    iconColor: 'cyan',
    accent: C.network[0],
    accent2: C.network[1],
  }),
  mushEntity('sensor.quest_wifi_connection', 'Wi‑Fi', 'mdi:wifi', 'cyan', C.network[0], C.network[1]),
  mushEntity('sensor.quest_wifi_ip_address', 'Adresse IP', 'mdi:ip-network', 'blue', C.network[0], C.network[1]),
  mushEntity('binary_sensor.quest_wifi_state', 'Wi‑Fi actif', 'mdi:wifi-check', 'green', C.network[0], C.network[1]),
  mushEntity('sensor.quest_network_type', 'Type réseau', 'mdi:transmission-tower', 'blue', C.network[0], C.network[1]),
  mushEntity('device_tracker.quest', 'Position Quest', 'mdi:crosshairs-gps', 'blue', C.network[0], C.network[1]),
  mushEntity('binary_sensor.quest_bluetooth_state', 'Bluetooth', 'mdi:bluetooth', 'blue', C.network[0], C.network[1]),
]);

const systemCol = zoneStack(C.system[0], C.system[1], [
  sectionBanner('Système', 'OS, stockage, écran', 'mdi:virtual-reality', C.system[0], C.system[1]),
  gaugeCard('sensor.quest_screen_brightness', 'Luminosité écran', 255, C.system[0], C.system[1]),
  mushEntity('sensor.quest_os_version', 'Version OS', 'mdi:android', 'purple', C.system[0], C.system[1]),
  mushEntity('sensor.quest_current_version', 'Build HA Companion', 'mdi:cellphone', 'purple', C.system[0], C.system[1]),
  mushEntity('sensor.quest_internal_storage', 'Stockage interne', 'mdi:harddisk', 'purple', C.system[0], C.system[1]),
  mushEntity('binary_sensor.quest_in_use', 'Casque utilisé', 'mdi:account-check', 'green', C.system[0], C.system[1]),
  mushEntity('binary_sensor.quest_device_locked', 'Appareil verrouillé', 'mdi:lock', 'orange', C.system[0], C.system[1]),
  mushEntity('binary_sensor.quest_device_secure', 'Sécurisé', 'mdi:shield-check', 'green', C.system[0], C.system[1]),
  mushEntity('sensor.quest_security_patch', 'Patch sécurité', 'mdi:security', 'purple', C.system[0], C.system[1]),
]);

const audioCol = zoneStack(C.audio[0], C.audio[1], [
  sectionBanner('Audio', 'Casque, micro, volumes', 'mdi:headphones', C.audio[0], C.audio[1]),
  gaugeCard('sensor.quest_volume_level_music', 'Volume musique', 100, C.audio[0], C.audio[1]),
  mushEntity('binary_sensor.quest_headphones', 'Casque audio', 'mdi:headphones', 'amber', C.audio[0], C.audio[1]),
  mushEntity('binary_sensor.quest_mic_muted', 'Micro coupé', 'mdi:microphone-off', 'red', C.audio[0], C.audio[1]),
  mushEntity('binary_sensor.quest_music_active', 'Musique en cours', 'mdi:music', 'amber', C.audio[0], C.audio[1]),
  mushEntity('sensor.quest_audio_mode', 'Mode audio', 'mdi:volume-high', 'amber', C.audio[0], C.audio[1]),
  mushEntity('sensor.quest_volume_level_notification', 'Vol. notifications', 'mdi:bell-ring', 'amber', C.audio[0], C.audio[1]),
  mushEntity('sensor.quest_volume_level_ringer', 'Vol. sonnerie', 'mdi:phone-ring', 'amber', C.audio[0], C.audio[1]),
]);

const diagCol = zoneStack(C.diag[0], C.diag[1], [
  sectionBanner('Diagnostics', 'App & réseau détaillé', 'mdi:chart-line', C.diag[0], C.diag[1]),
  mushEntity('sensor.quest_app_memory', 'Mémoire app', 'mdi:memory', 'grey', C.diag[0], C.diag[1]),
  mushEntity('sensor.quest_app_rx_gb', 'Données reçues', 'mdi:download', 'grey', C.diag[0], C.diag[1]),
  mushEntity('sensor.quest_app_tx_gb', 'Données envoyées', 'mdi:upload', 'grey', C.diag[0], C.diag[1]),
  mushEntity('binary_sensor.quest_app_inactive', 'App inactive', 'mdi:sleep', 'grey', C.diag[0], C.diag[1]),
  mushEntity('sensor.quest_last_update_trigger', 'Dernière synchro', 'mdi:update', 'grey', C.diag[0], C.diag[1]),
]);

const OCULUS_VIEW = {
  title: 'Oculus Quest 2',
  path: 'oculus-quest2',
  icon: 'mdi:virtual-reality',
  theme: THEME,
  type: 'sections',
  max_columns: 4,
  background: viewWatermarkBackground,
  sections: [
    { type: 'grid', cards: [batteryCol] },
    { type: 'grid', cards: [networkCol] },
    { type: 'grid', cards: [systemCol] },
    { type: 'grid', cards: [audioCol] },
    { type: 'grid', column_span: 4, cards: [diagCol] },
  ],
};

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;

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

const cmd = (type, payload = {}) => {
  const id = ++msgId;
  return new Promise((res, rej) => {
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });
};

const url_path = 'lovelace';
let cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'oculus-quest2');
if (idx < 0) {
  views.push(OCULUS_VIEW);
  console.log('Vue oculus-quest2 créée');
} else {
  views[idx] = OCULUS_VIEW;
  console.log('Vue oculus-quest2 mise à jour (Mushroom + jauges)');
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();
console.log(`Thème: ${THEME} | sections: ${OCULUS_VIEW.sections.length} | colonnes: ${OCULUS_VIEW.max_columns}`);