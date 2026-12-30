/**
 * Regénère les listes d'hôtes publics dans cloudflare-worker-protect-sous-domaines.js
 * depuis productLandingCatalog (source de vérité Next).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCT_LANDING_CATALOG } from '../src/data/productLandingCatalog';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workerPath = path.join(root, 'cloudflare-worker-protect-sous-domaines.js');

const fromCatalog = [...new Set(PRODUCT_LANDING_CATALOG.map((e) => e.host))].sort();

/** Hôtes landings / démos hors catalogue Next. */
const extraHosts = [
  'game.iahome.fr',
  'portail.iahome.fr',
  'reveil-intelligent.iahome.fr',
];

const all = [...new Set([...fromCatalog, ...extraHosts])].sort();
const expanded = [...new Set(all.flatMap((h) => [h, `www.${h}`]))].sort();

function formatSet(name: string, hosts: string[]): string {
  const lines = hosts.map((h) => `  '${h}',`);
  return `const ${name} = new Set([\n${lines.join('\n')}\n]);`;
}

const generatedBlock = `// <AUTO-LANDING-HOSTS>
// Mis à jour via scripts/generate-cloudflare-landing-hosts.ts
${formatSet('CATALOG_LANDING_HOSTS', expanded)}
// </AUTO-LANDING-HOSTS>`;

const worker = fs.readFileSync(workerPath, 'utf8');
const start = '// <AUTO-LANDING-HOSTS>';
const end = '// </AUTO-LANDING-HOSTS>';

if (!worker.includes(start) || !worker.includes(end)) {
  console.error('Marqueurs AUTO-LANDING-HOSTS introuvables dans', workerPath);
  process.exit(1);
}

const before = worker.slice(0, worker.indexOf(start));
const after = worker.slice(worker.indexOf(end) + end.length);
let patched = `${before}${generatedBlock}${after}`;

patched = patched.replace(
  /const HOSTS_SKIP_DOCUMENT_TOKEN = new Set\(\[[\s\S]*?\]\);/m,
  formatSet('HOSTS_SKIP_DOCUMENT_TOKEN', expanded)
);
patched = patched.replace(
  /const LANDING_PUBLIC_ROOT_HOSTS = new Set\(\[[\s\S]*?\]\);/m,
  formatSet('LANDING_PUBLIC_ROOT_HOSTS', expanded)
);

fs.writeFileSync(workerPath, patched, 'utf8');
console.log(
  `Worker mis à jour : ${all.length} hôtes (+ www) → ${expanded.length} entrées HOSTS_SKIP / LANDING_PUBLIC_ROOT.`
);