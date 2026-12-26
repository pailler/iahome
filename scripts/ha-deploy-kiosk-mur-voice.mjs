// Déploie kiosk-mur-voice.yaml + phrases Assist fr sur Home Assistant (SMB).
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const HA_SHARE = process.env.HA_CONFIG_SHARE || '\\\\192.168.1.51\\config';
const pkgSrc = join(root, 'docs/ha-packages/kiosk-mur-voice.yaml');
const sentSrc = join(root, 'docs/ha-packages/custom_sentences-fr-mur-ecran.yaml');
const restIncludeSrc = join(root, 'docs/ha-packages/rest_command_kiosk_pi.yaml');

mkdirSync(join(HA_SHARE, 'packages'), { recursive: true });
mkdirSync(join(HA_SHARE, 'custom_sentences', 'fr'), { recursive: true });

import { spawnSync } from 'node:child_process';
spawnSync(process.execPath, [join(root, 'scripts/ha-generate-mur-voice-package.mjs')], {
  stdio: 'inherit',
  cwd: root,
});

copyFileSync(pkgSrc, join(HA_SHARE, 'packages', 'kiosk_mur_voice.yaml'));
copyFileSync(sentSrc, join(HA_SHARE, 'custom_sentences', 'fr', 'mur_ecran.yaml'));
copyFileSync(restIncludeSrc, join(HA_SHARE, 'rest_command_kiosk_pi.yaml'));

console.log('Déployé:', join(HA_SHARE, 'packages', 'kiosk_mur_voice.yaml'));
console.log('Déployé:', join(HA_SHARE, 'custom_sentences', 'fr', 'mur_ecran.yaml'));
console.log('Déployé:', join(HA_SHARE, 'rest_command_kiosk_pi.yaml'));

const token = (readFileSync(join(root, '.env.home-assistant'), 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[
  1
]?.trim();
const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
if (!token) {
  console.warn('Pas de token — rechargez HA à la main (Paramètres → Système → Redémarrer)');
  process.exit(0);
}

const r = await fetch(`${HA}/api/services/homeassistant/reload_all`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: '{}',
});
if (!r.ok) {
  const r2 = await fetch(`${HA}/api/services/script/reload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  console.log('script/reload', r2.status);
} else {
  console.log('homeassistant/reload_all', r.status);
}
const rConv = await fetch(`${HA}/api/services/conversation/reload`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: '{}',
});
console.log('conversation/reload', rConv.status);