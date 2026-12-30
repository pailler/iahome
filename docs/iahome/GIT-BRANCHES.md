# Branches Git — iahome.fr uniquement

Objectif : que les agents et humains sachent **quelle branche sert à quoi** pour le site Next / Docker `iahome-app`, **sans mélanger** Pi, HA, portail `:8880`, ambiancesphotos, immo NAS.

## Gel production (ne pas casser la prod)

| Règle | Détail |
|-------|--------|
| **Branche prod inchangée** | `fix/restore-iahome-fr-modules` — **ne pas renommer** (le script `scripts/deploy-iahome-app.ps1` vérifie ce nom exact). |
| **Pas de deploy depuis cette doc** | Ce fichier ne déclenche aucun build Docker ni `git push`. |
| **Pas de suppression à distance** | Ne pas `git push origin --delete` sur `fix/restore-iahome-fr-modules`, `resend`, ou `main` sans validation explicite. |
| **Merge Resend** | Intégrer `resend` dans **restore** par merge local ; ne pas remplacer la prod par `resend` seul. |

État prod attendu : conteneur **`iahome-app`** sur **`192.168.1.58:3000`**, rebuild uniquement via `scripts/deploy-iahome-app.ps1` quand l’utilisateur le demande.

## Arborescence cible (nouveau travail iahome)

```
fix/restore-iahome-fr-modules     ← intégration / prod iahome.fr (source de vérité site)
├── merge depuis resend             ← emails / notifications
├── merge depuis iahome/<feature>   ← nouvelles features site
└── (optionnel) main                ← historique ; pas la ligne prod actuelle

iahome/<court-sujet>                ← à créer pour toute nouvelle feature Next/modules
  branche depuis : fix/restore-iahome-fr-modules
```

**Préfixes hors scope iahome** (même dépôt, autre cible) :

| Préfixe / branche | Projet réel | Action agent |
|-------------------|-------------|--------------|
| `cursor/pi-*`, `cursor/youtube-pi-*`, `cursor/bose-*` | rasp5 / mur Pi | Pas de deploy `iahome-app` |
| `ha`, `cursor/ha-*` | Instance HA | SSH Pi, packages HA |
| `cursor/*vote*`, `cursor/photobooth-*` | Modules iahome mais branches agent ponctuelles | Merger dans **restore** si validé, sinon laisser |
| `feature/*` | Vérifier le sujet ; favoriser `iahome/` à l’avenir | |

## Registre des branches iahome (état du dépôt)

Branches **locales ou distantes** liées au site / modules iahome (décembre 2025) :

| Branche | Rôle | Prod ? |
|---------|------|--------|
| `fix/restore-iahome-fr-modules` | **Intégration + deploy iahome.fr** | **Oui** |
| `resend` | Resend / emails admin API | Non (merge dans restore) |
| `main` | Ligne historique GitHub default | Non (ne pas déployer seul) |
| `master` | Ancien nom local | Non |
| `feature/favoris-karakeep-oidc-sso` | Feature SSO / favoris | Non |
| `cursor/iahome-login-promo-video-skill` | Skill vidéo promo login | Non |
| `cursor/integrate-ecosysteme-term-3ed6` | Doc / écosystème | Non |
| `cursor/setup-dev-environment-3ed6` | Environnement dev | Non |
| `cursor/essentiels-vote-integration-8504` | Vote essentiels | Non |
| `cursor/card-vote-banner-8504` | Bannière vote | Non |
| `cursor/fix-vote-module-access-token-8504` | JWT vote | Non |
| `cursor/vote-service-restore-8504` | Service vote | Non |
| `cursor/vote-supabase-iahome-8504` | Vote Supabase | Non |
| `cursor/vote-local-system-8504` | Vote local | Non |
| `cursor/photobooth-ipad-countdown-8504` | Photobooth | Non |

Pour une liste à jour classée automatiquement :

```powershell
.\scripts\iahome-git-branches-report.ps1
```

## Workflow agent — modification iahome.fr

1. Confirmer que la tâche concerne **Next / `src/` / `iahome-app`**, pas Pi ou portail.
2. `git fetch origin` (lecture seule OK).
3. Partir de `fix/restore-iahome-fr-modules` à jour.
4. Créer `iahome/<sujet-court>` pour le travail ; PR/merge vers **restore**.
5. **Ne pas** lancer `deploy-iahome-app.ps1` sauf demande explicite utilisateur.
6. Ne pas commiter de fichiers secrets (`.env*`).

## À faire plus tard (volontaire, hors prod)

- Renommer localement des branches `cursor/*vote*` terminées en tags `archive/vote-8504` — **uniquement après merge dans restore et sans toucher au remote prod**.
- Pousser le nom `iahome/prod` comme alias remote : **refusé tant que le script deploy garde `fix/restore-iahome-fr-modules`** (évite double vérité).

Voir aussi : [`AGENTS.md`](../../AGENTS.md), règle Cursor `iahome-fr-git.mdc`.