# Karakeep (Favoris IAHome) — Docker PC

Application [Karakeep](https://karakeep.app/) **0.36.0** (signets, recherche, crawler) exposée sur le PC en **127.0.0.1:3004**, avec accès public via **favoris.iahome.fr** (proxy Next.js + jeton module IAHome).

## Stack (3 conteneurs)

| Service | Image | Rôle |
|---------|--------|------|
| `karakeep-web` | `ghcr.io/karakeep-app/karakeep:0.36.0` | App + workers |
| `karakeep-chrome` | `ghcr.io/karakeep-app/karakeep-chrome:release` | Crawler / screenshots |
| `karakeep-meilisearch` | `getmeili/meilisearch:v1.55.0` | Recherche plein texte |

Définition : `docker-compose.prod.yml` (réseau `iahome-network`).

## Configuration

```powershell
copy docker-services\essentiels\karakeep\config.env.example docker-services\essentiels\karakeep\.env
# Éditer .env : NEXTAUTH_SECRET, MEILI_MASTER_KEY, NEXTAUTH_URL
```

`NEXTAUTH_URL` doit être **`https://favoris.iahome.fr`**.

## Démarrage

```powershell
cd C:\Users\AAA\Documents\iahome
docker compose -f docker-compose.prod.yml pull karakeep-web karakeep-chrome karakeep-meilisearch
docker compose -f docker-compose.prod.yml up -d karakeep-meilisearch karakeep-chrome karakeep-web
docker compose -f docker-compose.prod.yml up -d iahome-app
```

## Accès utilisateur IAHome

1. Fiche [https://iahome.fr/card/favoris](https://iahome.fr/card/favoris) → bouton d’accès (token module `favoris`).
2. Passage par `https://iahome.fr/favoris?token=…` (validation).
3. Redirection `https://favoris.iahome.fr/?token=…` → cookie de session gate → **Karakeep**.
4. **Synchronisation compte** : après le jeton IAHome, `/iahome/session` provisionne ou connecte automatiquement l’utilisateur Karakeep (même e-mail IAHome, mot de passe dérivé côté serveur — l’utilisateur n’a pas à s’inscrire sur `/signin`).

Sans token IAHome valide, seule la landing SEO `/` est publique ; le reste redirige vers la fiche produit.

Optionnel : `KARAKEEP_IAHOME_BRIDGE_SECRET` sur `iahome-app` (sinon repli sur `JWT_SECRET`) pour le hash des mots de passe pont.

## Vérification

```powershell
curl -sI http://127.0.0.1:3004/
docker logs karakeep-web --tail 50
```