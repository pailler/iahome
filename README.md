# iahome

**Topics GitHub :** `web`

Site [iahome.fr](https://iahome.fr) et landings `*.iahome.fr` — application **Next.js** en Docker (`iahome-app`).

## Rôle

- Vitrine, modules, proxies et authentification IAHome.
- **Hors scope de ce dépôt (autres repos)** : portail regispailler.fr, ambiancesphotos.fr, config Home Assistant, scripts Pi mur, immo NAS.

Carte complète : [`AGENTS.md`](AGENTS.md) · branches : [`docs/iahome/GIT-BRANCHES.md`](docs/iahome/GIT-BRANCHES.md).

## Dépôt GitHub

| Élément | Valeur |
|---------|--------|
| Remote actuel | `https://github.com/pailler/Iahome-2026.git` |
| Branche prod | `fix/restore-iahome-fr-modules` |
| Cible naming | dépôt **`iahome`** (voir [`docs/ecosystem/GITHUB-REPOS.md`](docs/ecosystem/GITHUB-REPOS.md)) |

## Prérequis

- Node 20+, Docker Desktop
- Fichiers `.env` locaux (non versionnés)

## Développement local

```powershell
cd C:\Users\AAA\Documents\iahome
npm ci
npm run dev
```

## Production (sur demande uniquement)

Ne pas lancer sans validation : la prod tourne sur **192.168.1.58:3000**.

```powershell
git checkout fix/restore-iahome-fr-modules
.\scripts\deploy-iahome-app.ps1
```

Vérifier : `docker exec iahome-app cat /app/.next/BUILD_ID` puis https://iahome.fr (Ctrl+F5).

## Relancer après incident

1. Branche **`fix/restore-iahome-fr-modules`** à jour.
2. `.\scripts\deploy-iahome-app.ps1` (rebuild conteneur `iahome-app`).
3. Tunnel Cloudflare : `cloudflare-active-config.yml` → sync `.\scripts\redeploy-cloudflared-config.ps1` (admin).