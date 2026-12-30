# Dépôts GitHub — un projet = un repo privé

Chaque service a son **dépôt**, des **topics** (`web`, `domotique`, `media`) et un **README** avec la procédure de relance.

| Repo | Topics | Dossier local (cible) | État GitHub |
|------|--------|-------------------------|-------------|
| **iahome** | `web` | `C:\Users\AAA\Documents\Github\iahome` | `pailler/iahome` (jonction → `Documents\iahome`) |
| **ambiancesphotos** | `web`, `media` | `C:\Users\AAA\Documents\Github\ambiancesphotos` | |
| **portail-regispailler** | `web` | `C:\Users\AAA\Documents\Github\portail-regispailler` | |
| **home-assistant** | `domotique` | `C:\Users\AAA\Documents\Github\home-assistant` | |
| **raspberry-pi** | `domotique` | `C:\Users\AAA\Documents\Github\raspberry-pi` | |
| **infra-maison** | `domotique` | `C:\Users\AAA\Documents\Github\infra-maison` | |
| **immo** | `web` | `C:\Users\AAA\Documents\Github\immo` | README seul sur GitHub |
| **video-davinci** | `media` | `C:\Users\AAA\Documents\Github\video-davinci` | |

Rapatriement : `.\scripts\github-rapatrier-documents.ps1` (jonctions si dossiers verrouillés par Cursor).

Sync auto (commit + push, niveau 3) : `.\scripts\github-sync-ecosystem.ps1` · planificateur `.\scripts\install-github-sync-scheduled-task.ps1` · doc [`WORKSPACES-GROK.md`](WORKSPACES-GROK.md).

## Création / topics (une fois connecté à GitHub)

```powershell
gh auth login
cd C:\Users\AAA\Documents\iahome
.\scripts\github-ecosystem-repos.ps1
```

Le script :

- crée les dépôts **privés** manquants ;
- applique les topics ;
- **ne modifie pas** la prod (pas de deploy Docker) ;
- **ne renomme pas** automatiquement `Iahome-2026` (action manuelle dans GitHub Settings si souhaité).

## Renommer `Iahome-2026` → `iahome`

1. Archiver ou supprimer l’ancien dépôt public `pailler/iahome` (sauvegardes Cursor 2025).
2. GitHub → **Iahome-2026** → Settings → **Repository name** → `iahome`.
3. Local : `git remote set-url origin https://github.com/pailler/iahome.git`

## Supprimer les anciens dépôts

Liste **conservée** : `iahome`, `Iahome-2026`, `ambiancesphotos`, `portail-regispailler`, `home-assistant`, `raspberry-pi`, `infra-maison`, `immo`, `video-davinci`.

```powershell
gh auth refresh -h github.com -s delete_repo
$env:GITHUB_DELETE_LEGACY_CONFIRM = "oui"
cd C:\Users\AAA\Documents\iahome
.\scripts\github-delete-legacy-repos.ps1
```

*(Décembre 2025 — hors liste, supprimables après accord : `rasp5-ha-kiosk`, `novembre-2025`, `20-aout-2025`, `ha`, `builder-cosmos-verse`, `lovable-baserow-buddies`, `sheet-scribe-events`, `docker-lovelace-view`. Migrer le utile vers `raspberry-pi` / `home-assistant` avant de supprimer `rasp5-ha-kiosk` et `ha`.)*

## Règle agents

Avant commit/push : vérifier le **bon dossier** et le **bon remote**. Ne pas pousser le monorepo iahome vers `ambiancesphotos`, etc.