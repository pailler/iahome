// Vue Lovelace oculus-quest2 : thème VR, colonnes par fonction (API storage).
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
};

const cardTint = (accent, accent2) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 18px;\n` +
    `  border-left: 6px solid ${accent};\n` +
    `  background: linear-gradient(145deg, ${accent}22 0%, ${accent2 || accent}10 40%, var(--card-background-color) 100%);\n` +
    `  box-shadow: 0 4px 20px ${accent}22;\n` +
    `  font-size: 1.05rem;\n` +
    `}\n` +
    `.primary {\n  font-size: 1.15rem !important;\n  font-weight: 600;\n}\n` +
    `.secondary {\n  font-size: 1rem !important;\n}\n`,
});

const banner = (title, sub, icon, accent, accent2) => ({
  type: 'markdown',
  content: `### ${icon ? `:${icon}:` : ''} **${title}**\n${sub}`,
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 20px;\n` +
      `  background: linear-gradient(135deg, ${accent} 0%, ${accent2} 100%);\n` +
      `  color: white;\n` +
      `  padding: 12px 16px;\n` +
      `  font-size: 1.1rem;\n` +
      `}\n`,
  },
});

const entitiesCard = (title, entities, accent, accent2) => ({
  type: 'entities',
  title,
  show_header_toggle: false,
  state_color: true,
  entities,
  card_mod: cardTint(accent, accent2),
});

const zoneStack = (accent, accent2, cards) => ({
  type: 'vertical-stack',
  card_mod: cardTint(accent, accent2),
  cards,
});

const batteryCol = zoneStack(C.battery[0], C.battery[1], [
  {
    type: 'gauge',
    entity: 'sensor.quest_battery_level',
    name: 'Niveau batterie',
    min: 0,
    max: 100,
    needle: true,
    severity: { green: 60, yellow: 25, red: 0 },
  },
  entitiesCard('Batterie & alimentation', [
    'binary_sensor.quest_is_charging',
    'sensor.quest_battery_state',
    'sensor.quest_battery_health',
    'sensor.quest_battery_power',
    'sensor.quest_charger_type',
    'binary_sensor.quest_power_save',
    'binary_sensor.quest_doze_mode',
  ], C.battery[0], C.battery[1]),
]);

const networkCol = entitiesCard(
  'Réseau & connectivité',
  [
    'sensor.quest_wifi_connection',
    'sensor.quest_wifi_signal_strength',
    'sensor.quest_wifi_ip_address',
    'binary_sensor.quest_wifi_state',
    'sensor.quest_network_type',
    'sensor.quest_public_ip_address',
    'sensor.quest_bluetooth_connection',
    'binary_sensor.quest_bluetooth_state',
    'sensor.quest_ble_transmitter',
    'device_tracker.quest',
  ],
  C.network[0],
  C.network[1],
);

const systemCol = entitiesCard(
  'Système & casque',
  [
    'sensor.quest_os_version',
    'sensor.quest_current_version',
    'sensor.quest_security_patch',
    'sensor.quest_last_reboot',
    'sensor.quest_internal_storage',
    'sensor.quest_external_storage',
    'sensor.quest_screen_brightness',
    'sensor.quest_screen_off_timeout',
    'binary_sensor.quest_device_locked',
    'binary_sensor.quest_device_secure',
    'binary_sensor.quest_in_use',
    'binary_sensor.quest_interactive',
    'sensor.quest_current_time_zone',
    'sensor.quest_next_alarm',
    'binary_sensor.quest_work_profile',
  ],
  C.system[0],
  C.system[1],
);

const audioCol = entitiesCard(
  'Audio & volumes',
  [
    'sensor.quest_audio_mode',
    'binary_sensor.quest_headphones',
    'binary_sensor.quest_mic_muted',
    'binary_sensor.quest_speakerphone',
    'binary_sensor.quest_music_active',
    'sensor.quest_ringer_mode',
    'sensor.quest_volume_level_music',
    'sensor.quest_volume_level_notification',
    'sensor.quest_volume_level_ringer',
    'sensor.quest_volume_level_system',
    'sensor.quest_volume_level_alarm',
    'sensor.quest_volume_level_call',
  ],
  C.audio[0],
  C.audio[1],
);

const diagCol = entitiesCard(
  'App & diagnostics',
  [
    'sensor.quest_app_memory',
    'sensor.quest_app_rx_gb',
    'sensor.quest_app_tx_gb',
    'sensor.quest_total_rx_gb',
    'sensor.quest_total_tx_gb',
    'binary_sensor.quest_app_inactive',
    'sensor.quest_app_importance',
    'sensor.quest_app_standby_bucket',
    'sensor.quest_last_update_trigger',
  ],
  '#64748b',
  '#334155',
);

const OCULUS_VIEW = {
  title: 'Oculus Quest 2',
  path: 'oculus-quest2',
  icon: 'mdi:virtual-reality',
  theme: THEME,
  type: 'sections',
  max_columns: 2,
  sections: [
    {
      type: 'grid',
      column_span: 2,
      cards: [
        banner('Oculus Quest 2', 'HA dans le casque — gros contrastes, 2 colonnes', '', '#6366f1', '#4f46e5'),
      ],
    },
    { type: 'grid', cards: [batteryCol] },
    { type: 'grid', cards: [networkCol] },
    { type: 'grid', cards: [systemCol] },
    { type: 'grid', cards: [audioCol] },
    { type: 'grid', cards: [diagCol] },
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
  console.log('Vue oculus-quest2 mise à jour');
}
cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
ws.close();
console.log(`Thème vue: ${THEME}, sections: ${OCULUS_VIEW.sections.length}, max_columns: ${OCULUS_VIEW.max_columns}`);