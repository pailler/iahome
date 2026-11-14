// Capture écran kiosque (Wayfire) après navigation — preuves visuelles.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const HA = process.env.HA_URL || 'http://192.168.1.51:8123';
const token = (readFileSync('.env.home-assistant', 'utf8').match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const SSH =
  'ssh -i "' + (process.env.USERPROFILE || '') + '\\.ssh\\id_ed25519_rasp5" -o BatchMode=yes rasp5@192.168.1.56';
const STORE =
  process.env.KIOSK_PROOF_DIR ||
  'C:\\Users\\AAA\\AppData\\Local\\Cursor\\AgentStores\\cursor_agent_stores\\bc-77f24977-9817-4405-a684-9db6bae61f93\\files\\media';

const cases = [
  { file: 'kiosk-proof-music-assistant.png', path: '/d5369777_music_assistant', ecran_id: 'music-assistant' },
  { file: 'kiosk-proof-integrations.png', path: '/config/integrations', ecran_id: 'config-integrations' },
  { file: 'kiosk-proof-automations.png', path: '/config/automation/dashboard', ecran_id: 'config-automation' },
];

const waitMs = Number(process.env.KIOSK_PROOF_WAIT_MS || 28000);

for (const c of cases) {
  await fetch(`${HA}/api/services/script/mural_naviguer_mur`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: c.path, ecran_id: c.ecran_id }),
  });
  await new Promise((r) => setTimeout(r, waitMs));
  const remote = `/tmp/${c.file}`;
  execSync(
    `${SSH} "bash -lc '. ~/bin/kiosk-session-env.sh; . ~/.config/ha-kiosk.env; export WAYLAND_DISPLAY=wayland-1 DISPLAY=:0; grim ${remote}; ls -la ${remote}'"`,
    { stdio: 'inherit' },
  );
  const local = `${STORE}\\${c.file}`;
  execSync(
    `scp -i "${process.env.USERPROFILE}\\.ssh\\id_ed25519_rasp5" rasp5@192.168.1.56:${remote} "${local}"`,
    { stdio: 'inherit' },
  );
  console.log(c.file, '→', local);
}