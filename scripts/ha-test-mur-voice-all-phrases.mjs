// Test conversation/process pour chaque écran pi + iahome.fr
import { readFileSync, writeFileSync } from 'node:fs';
import { MUR_VOICE_ROUTES } from './mur-voice-pi-routes.mjs';

const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const hdr = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

const tests = MUR_VOICE_ROUTES.map((r) => ({
  code: r.code,
  text: `sur le mur affiche ${r.phrases[0]}`,
}));
tests.push({ code: 'url_iahome', text: 'affiche iahome.fr sur le mur' });

const results = [];
for (const t of tests) {
  const r = await fetch(`${HA}/api/conversation/process`, {
    method: 'POST',
    headers: hdr,
    body: JSON.stringify({ text: t.text, language: 'fr' }),
  });
  const body = await r.text();
  let speech = '';
  let ok = r.status === 200;
  try {
    const j = JSON.parse(body);
    speech = j.response?.speech?.plain?.speech || '';
    if (j.response?.response_type === 'error') ok = false;
  } catch {
    ok = false;
  }
  results.push({ ...t, status: r.status, ok, speech });
  console.log(ok ? 'OK' : 'FAIL', t.text, '→', speech || body.slice(0, 80));
  await new Promise((x) => setTimeout(x, 2500));
}

writeFileSync('scripts/.mur-voice-conversation-test.json', JSON.stringify(results, null, 2));
const bad = results.filter((x) => !x.ok);
if (bad.length) {
  console.error(bad.length, 'échecs');
  process.exit(1);
}
console.log('Tous', results.length, 'phrases OK');