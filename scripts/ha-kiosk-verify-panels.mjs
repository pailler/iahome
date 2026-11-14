// Vérifie navigation kiosque (mural_naviguer_mur) + URL Chromium / Firefox.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const SSH =
  'ssh -i "' + (process.env.USERPROFILE || '') + '\\.ssh\\id_ed25519_rasp5" -o BatchMode=yes rasp5@192.168.1.56';

const cases = [
  { label: 'Music Assistant', path: '/d5369777_music_assistant', ecran_id: 'music-assistant', expect: 'd5369777_music_assistant' },
  { label: 'Intégrations', path: '/config/integrations', ecran_id: 'config-integrations', expect: 'config/integrations' },
  { label: 'Automatisations', path: '/config/automation/dashboard', ecran_id: 'config-automation', expect: 'config/automation/dashboard' },
  { label: 'Plan 3D', path: '/lovelace/floorplan', ecran_id: 'floorplan', expect: 'lovelace/floorplan' },
];

for (const c of cases) {
  await fetch(`${HA}/api/services/script/mural_naviguer_mur`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: c.path, ecran_id: c.ecran_id }),
  });
  await new Promise((r) => setTimeout(r, 14000));
  const log = execSync(`${SSH} "tail -8 ~/kiosk.log | strings | grep -E 'ha-chromium|navigate:' | tail -2"`, {
    encoding: 'utf8',
  });
  const proc = execSync(`${SSH} "ps aux | grep -E 'chromium.*8123|firefox-esr.*--start-maximized' | grep -v grep | head -1"`, {
    encoding: 'utf8',
  });
  const okAuth = log.includes('authSig=') && log.includes(c.expect);
  const okProc = proc.includes(c.expect) || proc.includes('8123');
  console.log(c.label, { okAuth, okProc, logLine: log.trim().slice(-120), proc: proc.trim().slice(0, 140) });
}