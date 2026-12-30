#!/usr/bin/env node
/**
 * Génère nas-diaporama-manifest.json pour mural-nas-diaporama.html (HA /local/).
 *
 * Usage:
 *   node scripts/generate-nas-diaporama-manifest.mjs
 *
 * Variables (.env.home-assistant ou env) :
 *   NAS_DIAPORAMA_SOURCE   — dossier source (ex. \\192.168.1.50\photo\Diaporama ou D:\NAS\Photos)
 *   HA_WWW_NAS_DIR         — cible HA (ex. \\192.168.1.51\config\www\nas-diaporama)
 *   NAS_DIAPORAMA_COPY     — "1" pour copier les nouvelles images vers HA (sinon manifest seulement sur HA_WWW)
 *
 * Sans NAS_DIAPORAMA_SOURCE : scanne uniquement HA_WWW_NAS_DIR ou home-assistant/www/nas-diaporama local.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { createHash } from 'node:crypto';

const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.heic']);

function loadEnv() {
  const paths = ['.env.home-assistant', '.env'];
  for (const p of paths) {
    try {
      const text = readFileSync(p, 'utf8');
      const get = (k) => (text.match(new RegExp(`^${k}=(.*)$`, 'm')) || [])[1]?.trim();
      return {
        source: process.env.NAS_DIAPORAMA_SOURCE || get('NAS_DIAPORAMA_SOURCE') || '',
        haWww: process.env.HA_WWW_NAS_DIR || get('HA_WWW_NAS_DIR') || '',
        copy: (process.env.NAS_DIAPORAMA_COPY || get('NAS_DIAPORAMA_COPY') || '') === '1',
        haUrl: process.env.HA_URL || get('HA_URL') || 'http://192.168.1.51:8123',
      };
    } catch {
      /* ignore */
    }
  }
  return {
    source: process.env.NAS_DIAPORAMA_SOURCE || '',
    haWww: process.env.HA_WWW_NAS_DIR || '',
    copy: process.env.NAS_DIAPORAMA_COPY === '1',
    haUrl: process.env.HA_URL || 'http://192.168.1.51:8123',
  };
}

function listImagesRecursive(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (name.startsWith('.')) continue;
      listImagesRecursive(full, acc);
    } else if (IMG_EXT.has(extname(name).toLowerCase())) {
      acc.push({ full, name, mtime: st.mtimeMs, size: st.size });
    }
  }
  return acc;
}

function safeDestName(relPath) {
  return createHash('sha1').update(relPath).digest('hex').slice(0, 12) + extname(relPath).toLowerCase();
}

function resolveHaDirs(cfg) {
  const fallbacks = [
    cfg.haWww,
    join(process.cwd(), '..', 'ha', 'home-assistant', 'www', 'nas-diaporama'),
    join(process.cwd(), '..', 'rasp5-ha-kiosk', 'home-assistant', 'www', 'nas-diaporama'),
    join(process.cwd(), 'home-assistant', 'www', 'nas-diaporama'),
  ].filter(Boolean);
  const imgDir = fallbacks.find((d) => existsSync(join(d, '..')) || existsSync(d)) || fallbacks[0];
  const wwwRoot = imgDir ? join(imgDir, '..') : join(process.cwd(), 'nas-diaporama-out', 'www');
  if (!existsSync(imgDir)) mkdirSync(imgDir, { recursive: true });
  return { imgDir, wwwRoot };
}

const cfg = loadEnv();
const { imgDir, wwwRoot } = resolveHaDirs(cfg);

let catalog = [];

if (cfg.source && existsSync(cfg.source)) {
  const found = listImagesRecursive(cfg.source);
  console.log(`Source NAS: ${found.length} image(s) dans ${cfg.source}`);
  for (const f of found) {
    const rel = f.full.slice(cfg.source.length).replace(/^[/\\]/, '');
    const destName = safeDestName(rel);
    const destPath = join(imgDir, destName);
    if (cfg.copy || !existsSync(destPath)) {
      try {
        copyFileSync(f.full, destPath);
      } catch (e) {
        console.warn(`Copie ignorée ${rel}:`, e.message);
        continue;
      }
    }
    catalog.push({
      src: `/local/nas-diaporama/${destName}`,
      name: basename(rel),
      title: basename(rel, extname(rel)),
    });
  }
} else {
  const found = listImagesRecursive(imgDir);
  console.log(`Scan HA www: ${found.length} image(s) dans ${imgDir}`);
  catalog = found.map((f) => ({
    src: `/local/nas-diaporama/${f.name}`,
    name: f.name,
    title: basename(f.name, extname(f.name)),
  }));
}

catalog.sort((a, b) => a.name.localeCompare(b.name, 'fr'));

const manifest = {
  title: 'Photos NAS',
  intervalSec: 10,
  generatedAt: new Date().toISOString(),
  source: cfg.source || imgDir,
  images: catalog.map((c) => c.src),
  photos: catalog,
};

const manifestPath = join(wwwRoot, 'nas-diaporama-manifest.json');
const manifestInAlbum = join(imgDir, 'manifest.json');
const manifestBody = JSON.stringify(manifest, null, 2);
writeFileSync(manifestPath, manifestBody, 'utf8');
writeFileSync(manifestInAlbum, manifestBody, 'utf8');

const htmlSrcHa = join(process.cwd(), '..', 'ha', 'home-assistant', 'www', 'mural-nas-diaporama.html');
const htmlSrcLegacy = join(process.cwd(), '..', 'rasp5-ha-kiosk', 'home-assistant', 'www', 'mural-nas-diaporama.html');
const htmlLocal = join(process.cwd(), 'home-assistant', 'www', 'mural-nas-diaporama.html');
// htmlLocal prioritaire (shuffle aléatoire) si présent
const htmlDest = join(wwwRoot, 'mural-nas-diaporama.html');
for (const src of [htmlLocal, htmlSrcHa, htmlSrcLegacy]) {
  if (existsSync(src)) {
    copyFileSync(src, htmlDest);
    break;
  }
}

console.log(`Manifest: ${manifestPath} (${catalog.length} photos)`);
console.log(`Lecteur mur: ${cfg.haUrl.replace(/\/$/, '')}/local/mural-nas-diaporama.html`);
if (!catalog.length) {
  console.log('');
  console.log('Aucune photo. Options :');
  console.log('  1) Copiez des JPG dans config/www/nas-diaporama/ sur le NAS HA');
  console.log('  2) Ou définissez NAS_DIAPORAMA_SOURCE=\\\\VOTRE_NAS\\partage\\photos et NAS_DIAPORAMA_COPY=1');
  process.exit(1);
}
