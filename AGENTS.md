# Agents — carte des projets (ne pas confondre)

Ce dépôt Git **iahome** contient surtout **iahome.fr** et des outils liés (scripts Pi, docs HA, tunnel). D’autres sites ont **leur propre dépôt ou hôte**. Avant de builder, déployer ou merger : identifier le **projet**, pas seulement la branche.

## Registre rapide

| Projet | Où c’est | Branche / flux Git | Déploiement (production) | À ne pas faire |
|--------|-----------|-------------------|---------------------------|----------------|
| **iahome.fr** (+ `*.iahome.fr` landings) | Ce repo : `src/`, `docker-compose.prod.yml` | **`fix/restore-iahome-fr-modules`** (intègre `resend` si besoin) | `scripts/deploy-iahome-app.ps1` → Docker **`192.168.1.58:3000`** `iahome-app` | Ne pas déployer **`resend`** ou **`main` seuls** comme prod vitrine ; pas de `npm start` sur le PC pour la prod |
| **Resend / emails admin** | `src/utils/*Resend*`, `src/app/api/notification-*` | **`resend`** (à fusionner dans restore, pas déployer seul) | Inclus dans rebuild **iahome-app** après merge | Ne pas traiter `resend` comme version du site |
| **Home Assistant (instance)** | VM / Pi — **`ha.regispailler.fr`** | Branches **`ha`**, **`cursor/pi-*`** — configs dans `docs/ha-packages/`, scripts `scripts/rasp5*` | SSH sur **Pi rasp5** (`192.168.1.56`), pas le conteneur Next | Ne pas redémarrer `iahome-app` pour un changement kiosque mur |
| **Home Assistant (module iahome)** | Fiche + ressources — `homeassistant.iahome.fr` | Même branche que **iahome.fr** | Via **iahome-app** | ≠ config de l’instance VM |
| **Mon PC (dev + tunnel)** | `192.168.1.150`, `C:\ProgramData\cloudflared\config.yml`, `cloudflare-active-config.yml` | Commits tunnel dans ce repo ; sync manuelle vers ProgramData | Redémarrer service **cloudflared** (admin) | Ne pas confondre IP **.150** (dev) et **.58** (Docker prod) |
| **Portail regispailler.fr** | Stack locale **`:8880`** (hors Next iahome) | Souvent autre dépôt / NAS — pas `src/app` iahome | Tunnel → **8880**, pas **3000** | Ne pas `docker compose iahome-app` pour le portail perso |
| **ambiancesphotos.fr** | **`C:\Users\AAA\Documents\Github\ambiancesphotos`** | Branches de **ce** dépôt-là | Tunnel **`:9003`** → NAS | Ne pas builder dans **iahome** |
| **immo.regispailler.fr** | NAS **`192.168.1.130`** | Voir `docs/DEPLOY_REAL_ESTATE.md` | Scripts NAS / `docker` sur Synology | Pas sur `iahome-app` |
| **rasp5 (mur Pi, kiosque)** | Pi **`192.168.1.56`**, `docs/rasp5-*`, `scripts/rasp5-*` | Préfixe **`cursor/pi-*`** | Scripts sur le Pi (`~/bin/`) | Isoler des changements **iahome** Next.js |

Référence détaillée : [`docs/ARCHITECTURE-NUMERIQUE/GUIDE-ARCHITECTURE-NUMERIQUE.md`](docs/ARCHITECTURE-NUMERIQUE/GUIDE-ARCHITECTURE-NUMERIQUE.md).

## Dépôts GitHub (un projet = un repo privé)

Registre et script de création : [`docs/ecosystem/GITHUB-REPOS.md`](docs/ecosystem/GITHUB-REPOS.md) · `.\scripts\github-ecosystem-repos.ps1` (après `gh auth login`). **Ne remplace pas** un deploy prod sans demande explicite.

## iahome.fr seul — branches (détail)

Registre complet, gel prod et liste des branches : **[`docs/iahome/GIT-BRANCHES.md`](docs/iahome/GIT-BRANCHES.md)**.  
Rapport local (lecture seule) : `.\scripts\iahome-git-branches-report.ps1`.

**Gel prod** : ne pas renommer `fix/restore-iahome-fr-modules` ; ne pas supprimer de branches distantes ni lancer deploy Docker sans demande explicite.

## Convention de branches (recommandée)

| Préfixe | Usage |
|---------|--------|
| `fix/restore-iahome-fr-modules` | **Ligne de prod iahome.fr** (branche d’intégration) — nom figé |
| `iahome/<sujet>` | **Nouvelles** features site / modules (depuis restore) |
| `feature/*`, `cursor/*vote*`, `cursor/photobooth-*` | Existant — merger dans restore si validé ; préférer `iahome/` pour le nouveau |
| `resend/` ou branche `resend` | Email Resend uniquement — **merger dans restore**, pas déployer seule |
| `cursor/pi-*`, `ha` | Raspberry Pi, kiosque, Home Assistant — **hors scope iahome deploy** |
| `cursor/*` (autre) | Tâches agent ponctuelles — merger ou archiver après usage |

## Checklist agent avant deploy iahome.fr

1. Branche = **`fix/restore-iahome-fr-modules`** (ou script refus).
2. `docker exec iahome-app cat /app/.next/BUILD_ID` après deploy.
3. Comparer avec https://iahome.fr (Ctrl+F5).
4. Nettoyage anciennes images : `scripts/cleanup-old-iahome-deploy.ps1`.