# Grok Build / Cursor — un espace de travail par projet

Objectif : **multitâche** (plusieurs agents en parallèle) sans mélanger iahome.fr, le portail `:8880`, le Pi, etc.

## Règle d’or

| Faire | Éviter |
|-------|--------|
| **Une fenêtre Grok Build = un dossier** sous `C:\Users\AAA\Documents\Github\<projet>` | Un workspace multi-racines avec les 8 repos pour coder |
| Vérifier `git remote -v` avant push | Ouvrir deux fenêtres sur la même jonction `iahome` |
| Sync auto via `scripts/github-sync-ecosystem.ps1` | Deploy Docker depuis ce script |

## Dossiers à ouvrir (File → Open Folder)

| Dossier | Repo GitHub | Branche de travail |
|---------|-------------|-------------------|
| `Github\iahome` | `pailler/iahome` | `fix/restore-iahome-fr-modules` |
| `Github\ambiancesphotos` | `pailler/ambiancesphotos` | `main` |
| `Github\portail-regispailler` | `pailler/portail-regispailler` | `ha` |
| `Github\home-assistant` | `pailler/home-assistant` | `main` |
| `Github\raspberry-pi` | `pailler/raspberry-pi` | `main` |
| `Github\infra-maison` | `pailler/infra-maison` | `main` |
| `Github\immo` | `pailler/immo` | `main` |
| `Github\video-davinci` | `pailler/video-davinci` | `main` |

Les chemins `Github\iahome` et `Github\ambiancesphotos` sont souvent des **jonctions** vers `Documents\iahome` et `Documents\ambiancesphotos` : un seul clone Git, une seule fenêtre à la fois.

## Synchronisation automatique GitHub (niveau 3)

Script : **`scripts/github-sync-ecosystem.ps1`**

- Parcourt la liste blanche des 8 repos.
- Sur la branche configurée : `git add -A`, commit `chore(sync): sauvegarde automatique …` si fichiers propres, puis `push`.
- **Refuse** de committer `.env`, `credentials.json`, `node_modules`, `cloudflared.exe`, `traefik/acme.json`, etc.
- **Ne pousse pas** si le dépôt est **en retard** sur `origin` (pull manuel d’abord).
- **Ne fait jamais** de `git push --force`.
- **Ne déploie pas** la prod.

```powershell
cd C:\Users\AAA\Documents\Github\iahome   # ou Documents\iahome
.\scripts\github-sync-ecosystem.ps1 -DryRun
.\scripts\github-sync-ecosystem.ps1
.\scripts\github-sync-ecosystem.ps1 -Auto -OnlyRepo iahome,ambiancesphotos
```

Planificateur Windows (toutes les heures) :

```powershell
.\scripts\install-github-sync-scheduled-task.ps1
# ou .\scripts\install-github-sync-scheduled-task.ps1 -IntervalMinutes 30
```

Logs : `%LOCALAPPDATA%\iahome\logs\github-sync.log`

Variables d’environnement (tâche planifiée → Propriétés → Environnement utilisateur) :

| Variable | Effet |
|----------|--------|
| `GITHUB_SYNC_AUTO=oui` | Équivalent `-Auto` |
| `GITHUB_SYNC_IAHOME_MAIN=oui` | Après push restore, aligne aussi `main` sur GitHub |

## Agents cloud

Les agents cloud lisent **GitHub** : lancer une sync (ou attendre la tâche planifiée) avant de démarrer un job sur une branche distante.

## Références

- Registre des repos : [`GITHUB-REPOS.md`](GITHUB-REPOS.md)
- Carte projets / prod : [`AGENTS.md`](../../AGENTS.md) à la racine du dépôt iahome