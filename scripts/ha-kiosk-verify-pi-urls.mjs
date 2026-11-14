// Vérifie que chaque bouton pi charge la bonne URL (kiosk-last-ha-url).
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const pi = JSON.parse(readFileSync('scripts/.pi-view-floorplan-verify.json', 'utf8'));
const SSH =
  'ssh -i "' + (process.env.USERPROFILE || '') + '\\.ssh\\id_ed25519_rasp5" -o BatchMode=yes rasp5@192.168.1.56';

const buttons = [];
const walk = (cards) => {
  for (const c of cards || []) {
    if (c.tap_action?.service === 'script.mural_naviguer_mur') {
      buttons.push({ primary: c.primary, path: c.tap_action.data.path, ecran_id: c.tap_action.data.ecran_id });
    }
    walk(c.cards);
  }
};
for (const sec of pi.sections || []) walk(sec.cards);
const list = [...new Map(buttons.map((b) => [b.path, b])).values()];

const wait = Number(process.env.AUDIT_WAIT_MS || 12000);
const results = [];

for (const b of list) {
  await fetch(`${HA}/api/services/script/mural_naviguer_mur`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: b.path, ecran_id: b.ecran_id }),
  });
  await new Promise((r) => setTimeout(r, wait));
  const url = execSync(`${SSH} "cat ~/.cache/kiosk-last-ha-url 2>/dev/null | tr -d '\\n'"`, { encoding: 'utf8' }).trim();
  const expectPath = b.path.replace(/^\//, '');
  const ok = url.includes('authSig') && (url.includes(expectPath) || url.includes(encodeURIComponent(expectPath)));
  results.push({ ...b, url: url.slice(0, 140), ok });
  console.log(ok ? 'OK' : 'FAIL', b.primary);
}

writeFileSync('scripts/.pi-kiosk-url-verify.json', JSON.stringify(results, null, 2));
const bad = results.filter((r) => !r.ok);
console.log(bad.length, 'échecs sur', results.length);
if (bad.length) {
  console.log(bad.map((b) => `${b.primary} → ${b.url}`).join('\n'));
  process.exit(1);
}