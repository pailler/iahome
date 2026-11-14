// Test script.mural_ecran_vocal + optionnellement Assist conversation.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const SSH =
  'ssh -i "' + (process.env.USERPROFILE || '') + '\\.ssh\\id_ed25519_rasp5" -o BatchMode=yes rasp5@192.168.1.56';

const hdr = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

async function waitScriptIdle() {
  for (let i = 0; i < 30; i++) {
    const st = await fetch(`${HA}/api/states/script.mural_ecran_vocal`, { headers: hdr });
    const j = await st.json();
    if (j.state === 'off') return;
    await new Promise((r) => setTimeout(r, 500));
  }
}

const apiTest = process.argv.includes('--api-only');
const ecran = process.env.MURAL_VOICE_TEST || 'music_assistant';

const call = await fetch(`${HA}/api/services/script/mural_ecran_vocal`, {
  method: 'POST',
  headers: hdr,
  body: JSON.stringify({ ecran }),
});
console.log('script.mural_ecran_vocal', ecran, '→ HTTP', call.status);
await waitScriptIdle();

const active = await fetch(`${HA}/api/states/input_text.mural_ecran_actif`, { headers: hdr });
console.log('mural_ecran_actif', (await active.json()).state);

if (!apiTest) {
  await new Promise((r) => setTimeout(r, 8000));
  const log = execSync(`${SSH} "grep -a 'navigate:\\|return-ha:\\|ha-chromium' ~/kiosk.log | tail -3"`, {
    encoding: 'utf8',
  });
  console.log('kiosk.log:', log.trim());
}

if (process.argv.includes('--assist')) {
  const text = process.argv[process.argv.indexOf('--assist') + 1] || 'sur le mur affiche music assistant';
  const conv = await fetch(`${HA}/api/conversation/process`, {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ text, language: 'fr' }),
  });
  console.log('conversation:', JSON.stringify(await conv.json(), null, 2).slice(0, 1200));
}