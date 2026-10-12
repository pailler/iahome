# GitHub — garder le dépôt IAHome privé

Le guide [GUIDE-ARCHITECTURE-NUMERIQUE.md](./GUIDE-ARCHITECTURE-NUMERIQUE.md) contient l’architecture réelle (IPs, tunnels, emails). **Ne pas** héberger ce contenu dans un dépôt **public**.

## Dépôt concerné

- **Nom canonique** : [pailler/Iahome-2026](https://github.com/pailler/Iahome-2026)
- L’ancien remote `fevrier-2026` redirige vers ce dépôt.

## Passer en privé (interface web)

1. Se connecter à GitHub avec le compte **propriétaire** (`pailler`).
2. Ouvrir **Settings** du dépôt :  
   https://github.com/pailler/Iahome-2026/settings
3. Descendre jusqu’à **Danger Zone** → **Change repository visibility**.
4. Choisir **Make private** et confirmer.

## Passer en privé (GitHub CLI)

```powershell
# Une seule fois
& "$env:ProgramFiles\GitHub CLI\gh.exe" auth login

# Depuis la racine du dépôt iahome
.\scripts\set-iahome-github-private.ps1
```

## Vérifier la visibilité

Sans authentification, l’API publique ne doit **pas** exposer le dépôt une fois privé :

```powershell
Invoke-RestMethod -Uri "https://api.github.com/repos/pailler/Iahome-2026" -ErrorAction SilentlyContinue
```

- Dépôt **privé** : réponse **404** pour les anonymes.
- Dépôt **public** : JSON avec `"private": false`.

## Bonnes pratiques

- Ne pas activer **GitHub Pages** sur ce repo.
- Limiter les **collaborators** au strict nécessaire.
- Le PDF du guide (`*.pdf`) reste ignoré par Git (`.gitignore`) — le générer en local si besoin.

*Octobre 2026*
