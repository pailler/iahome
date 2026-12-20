#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Resend } from 'resend';

const projectRoot = path.resolve(import.meta.dirname, '..');

function loadEnvFile(fileName) {
  const filePath = path.join(projectRoot, fileName);
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

for (const fileName of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  loadEnvFile(fileName);
}

const recipient =
  process.env.DAILY_REPORT_EMAIL ||
  process.argv.find((arg) => arg.startsWith('--email='))?.slice('--email='.length) ||
  'formateur_tic@hotmail.com';

const now = new Date();
const parisTime = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'full',
  timeStyle: 'long',
}).format(now);

async function checkUrl(name, url, timeoutMs = 10000) {
  const startedAt = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'IAHome-Daily-Diagnostic/1.0' },
      redirect: 'follow',
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);
    return {
      name,
      url,
      ok: response.status >= 200 && response.status < 400,
      status: response.status,
      responseTime: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      name,
      url,
      ok: false,
      status: 0,
      responseTime: Date.now() - startedAt,
      error: error instanceof Error ? error.message : 'Erreur réseau',
    };
  }
}

function checkDockerContainers() {
  try {
    const output = execFileSync(
      'docker',
      ['ps', '-a', '--format', '{{.Names}}\t{{.Status}}'],
      { encoding: 'utf8', timeout: 10000 }
    );
    const rows = output
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const tab = line.indexOf('\t');
        return {
          name: tab >= 0 ? line.slice(0, tab) : line,
          status: tab >= 0 ? line.slice(tab + 1) : '',
        };
      });
    return rows.map((row) => ({
      name: row.name,
      present: true,
      status: row.status,
    }));
  } catch (error) {
    return [{
      name: 'Docker',
      present: false,
      status: error instanceof Error ? error.message : 'Docker indisponible',
    }];
  }
}

async function checkCloudflare() {
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const zoneId = process.env.CLOUDFLARE_ZONE_ID?.trim();
  if (!token || !zoneId) {
    return { name: 'Cloudflare', ok: false, detail: 'Jeton ou Zone ID manquant' };
  }
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    return {
      name: 'Cloudflare',
      ok: response.ok && data.success === true,
      detail: response.ok ? 'API authentifiée' : `Erreur API HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      name: 'Cloudflare',
      ok: false,
      detail: error instanceof Error ? error.message : 'Erreur API',
    };
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/>/g, '&gt;');
}

function statusBadge(ok) {
  return ok
    ? '<span style="color:#15803d;font-weight:bold">OK</span>'
    : '<span style="color:#b91c1c;font-weight:bold">À vérifier</span>';
}

function tableRows(rows) {
  return rows
    .map(
      (row) => `
        <tr>
          <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(row.name)}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${statusBadge(row.ok ?? row.present)}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(row.location || 'Non renseigné')}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(row.status ?? row.detail ?? row.url ?? '')}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${escapeHtml(row.action || (row.ok ?? row.present ? 'Aucune' : 'Vérifier les logs'))}</td>
          <td style="padding:8px;border:1px solid #e5e7eb">${row.statusCode ?? ''}</td>
        </tr>`
    )
    .join('');
}

const endpoints = [
  ['IAHome', 'https://iahome.fr/api/health'],
  ['IAHome landing MeTube', 'https://metube.iahome.fr'],
  ['Portail Régis Pailler', 'https://regispailler.fr'],
  ['NAS DSM', 'https://nas.regispailler.fr'],
  ['Home Assistant IAHome', 'https://homeassistant.iahome.fr'],
  ['Home Assistant domotique', 'https://ha.regispailler.fr'],
  ['Music Assistant', 'https://ma.regispailler.fr'],
  ['n8n', 'https://n8n.regispailler.fr/healthz'],
  ['Uptime Kuma', 'https://kuma.regispailler.fr'],
  ['Portainer IAHome', 'https://portainer.iahome.fr'],
  ['Portainer NAS', 'https://portainer.regispailler.fr'],
  ['Vaultwarden', 'https://vaultwarden.regispailler.fr'],
  ['Portfolio photo', 'https://photo.regispailler.fr'],
  ['Immobilier', 'https://immo.regispailler.fr'],
];

const SERVICE_LOCATIONS = {
  'IAHome': 'PC IAHome — 192.168.1.58:3000',
  'IAHome landing MeTube': 'Docker PC — metube-iahome:8081',
  'Portail Régis Pailler': 'NAS 192.168.1.130 — Docker :8880',
  'NAS DSM': 'NAS 192.168.1.130 — DSM :5000 / proxy :6401',
  'Home Assistant IAHome': 'PC IAHome — 192.168.1.58:8123',
  'Home Assistant domotique': 'VM / NAS — 192.168.1.51:8123',
  'Music Assistant': 'VM / NAS — 192.168.1.51:8095',
  'n8n': 'NAS 192.168.1.130 — Docker :5678',
  'Uptime Kuma': 'NAS 192.168.1.130 — Docker :3001',
  'Portainer IAHome': 'PC IAHome — Docker :9002',
  'Portainer NAS': 'NAS 192.168.1.130 — Docker :9000',
  'Vaultwarden': 'NAS 192.168.1.130 — Docker :8222',
  'Portfolio photo': 'PC IAHome — 192.168.1.58:9003',
  'Immobilier': 'NAS 192.168.1.130 — application immo',
  'Landing pages IAHome': 'PC IAHome — Next.js / landing publics',
};

function recommendedAction(row) {
  if (row.ok) return 'Aucune';
  const name = row.name;
  if (name === 'IAHome' || name === 'Landing pages IAHome') {
    return 'docker restart iahome-app puis vérifier docker logs iahome-app';
  }
  if (name === 'IAHome landing MeTube') {
    return 'docker restart metube-iahome puis vérifier docker logs metube-iahome';
  }
  if (name.includes('NAS') || name.includes('n8n') || name.includes('Kuma') || name.includes('Vaultwarden')) {
    return 'Vérifier le service sur le NAS 192.168.1.130 puis les logs Docker';
  }
  if (name.includes('Home Assistant')) {
    return 'Vérifier le service HA correspondant puis consulter les logs';
  }
  if (name.includes('Portainer')) {
    return 'Ouvrir Portainer et vérifier les conteneurs / connexions réseau';
  }
  return 'Vérifier l’URL publique, le conteneur local et les logs de l’application';
}

const [urlResults, cloudflare, landingStatus] = await Promise.all([
  Promise.all(endpoints.map(([name, url]) => checkUrl(name, url))),
  checkCloudflare(),
  checkUrl('Landing pages IAHome', 'https://iahome.fr/api/admin/check-landing-pages'),
]);

let landingSummary = '';
if (landingStatus.ok) {
  try {
    const response = await fetch('https://iahome.fr/api/admin/check-landing-pages', { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      landingSummary = `${data.okCount}/${data.results?.length ?? 34} disponibles`;
    }
  } catch {
    landingSummary = 'diagnostic landing indisponible';
  }
}

const dockerContainers = checkDockerContainers();
const failures = urlResults.filter((item) => !item.ok);
const dockerFailures = dockerContainers.filter((item) =>
  item.name === 'Docker'
    ? !item.present
    : item.present && !/Up|running|healthy/i.test(item.status)
);

const landingRow = {
  name: landingStatus.name,
  ok: landingStatus.ok,
  location: SERVICE_LOCATIONS[landingStatus.name] || 'PC IAHome',
  status: landingSummary || (landingStatus.error || `HTTP ${landingStatus.status}`),
  action: recommendedAction({
    name: landingStatus.name,
    ok: landingStatus.ok,
  }),
  responseTime: landingStatus.responseTime,
};

const endpointRows = urlResults.map((item) => ({
  name: item.name,
  ok: item.ok,
  location: SERVICE_LOCATIONS[item.name] || 'Emplacement à préciser',
  status: item.error || `HTTP ${item.status}`,
  action: recommendedAction(item),
  statusCode: `${item.status || '-'} · ${item.responseTime} ms`,
}));

const dockerRows = dockerContainers.map((item) => ({
  name: item.name,
  ok: item.present && /Up|running|healthy/i.test(item.status),
  location: 'PC Windows — Docker Desktop',
  status: item.status,
  action: item.present && /Up|running|healthy/i.test(item.status)
    ? 'Aucune'
    : `docker restart ${item.name} puis docker logs --tail 100 ${item.name}`,
  statusCode: item.present ? 'présent' : 'absent',
}));

const html = `
<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:Arial,sans-serif;color:#111827">
  <div style="max-width:920px;margin:auto;background:white;border-radius:12px;padding:24px">
    <h1 style="margin-top:0">Diagnostic quotidien des systèmes hébergés chez Régis Pailler</h1>
    <p><strong>Généré le :</strong> ${escapeHtml(parisTime)}</p>
    <h2>Résumé</h2>
    <ul>
      <li><strong>Services web en erreur :</strong> ${failures.length}</li>
      <li><strong>Conteneurs Docker à vérifier :</strong> ${dockerFailures.length}</li>
      <li><strong>Landing pages :</strong> ${escapeHtml(landingSummary || 'non disponible')}</li>
      <li><strong>Cloudflare :</strong> ${cloudflare.ok ? 'API authentifiée' : escapeHtml(cloudflare.detail)}</li>
    </ul>

    <h2>Services web et domaines</h2>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
      <thead>
        <tr>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Service</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">État</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Emplacement</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Détail</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Tâche de réparation</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Réponse</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows([landingRow, ...endpointRows])}
      </tbody>
    </table>

    <h2>Conteneurs Docker locaux</h2>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
      <thead>
        <tr>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Conteneur</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">État</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Emplacement</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Statut Docker</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Tâche de réparation</th>
          <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Présence</th>
        </tr>
      </thead>
      <tbody>${tableRows(dockerRows)}</tbody>
    </table>

    <h2>Configuration</h2>
    <p>Resend : ${process.env.RESEND_API_KEY ? 'configuré' : 'non configuré'} · Destinataire : ${escapeHtml(recipient)}</p>
    <p style="color:#6b7280;font-size:12px;margin-top:24px">
      Rapport automatique IAHome · Aucun secret ni token n’est inclus dans cet email.
    </p>
  </div>
</body>
</html>`;

const hasProblems = failures.length > 0 || dockerFailures.length > 0 || !cloudflare.ok;
const subject = hasProblems
  ? `⚠️ Diagnostic IAHome — ${failures.length} services, ${dockerFailures.length} conteneurs à vérifier`
  : '✅ Diagnostic IAHome — tous les contrôles sont OK';

const apiKey = process.env.RESEND_API_KEY?.trim();
if (!apiKey) {
  console.error('RESEND_API_KEY manquant');
  process.exit(1);
}

const resend = new Resend(apiKey);
const from = process.env.RESEND_FROM_EMAIL?.trim() || 'noreply@iahome.fr';
const result = await resend.emails.send({
  from: from.includes('<') ? from : `IAHome Diagnostic <${from}>`,
  to: recipient,
  subject,
  html,
});

if (result.error) {
  console.error('Erreur Resend:', result.error);
  process.exit(1);
}

console.log(JSON.stringify({
  sentTo: recipient,
  failures: failures.length,
  dockerFailures: dockerFailures.length,
  landingSummary,
  cloudflare: cloudflare.ok ? 'ok' : cloudflare.detail,
}));
