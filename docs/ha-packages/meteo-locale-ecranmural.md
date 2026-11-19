# Météo locale (ecranmural + plein écran)

Carte **RainViewer** historique **1 h** sur la colonne météo de `/lovelace/ecranmural` et vue panel `/lovelace/mur-carte-meteo-locale`.

## Cadrage carte (Île-de-France)

| Paramètre | Valeur |
|-----------|--------|
| `zoom_level` | **9** (avant ~6 : grande région) |
| `center_latitude` | **48.8566** |
| `center_longitude` | **2.3522** |

Même réglage sur la colonne et le panel (`applyIdfMapView` dans le script WS).

## Déploiement (réseau local)

Token HA dans `.env.home-assistant` à la racine du dépôt (non versionné) :

```bash
node scripts/ha-lovelace-add-meteo-locale-ecranmural.mjs
```

Diagnostic radar source : `node scripts/ha-lovelace-dump-ecranmural-meteo.mjs`

Preuve kiosk Pi : `node scripts/rasp5-kiosk-grim-capture-meteo-locale.mjs` (sur le Pi, réseau LAN).

## Fichiers associés (repo)

- `scripts/ha-lovelace-add-meteo-locale-ecranmural.mjs` — mise à jour Lovelace (WS)
- `scripts/mur-voice-pi-routes.mjs` — route `mur_carte_meteo_locale`
- `scripts/kiosk-verify-mur-pinch-views.py` — pinch Leaflet sur la vue panel

Après déploiement : **Ctrl+F5** sur Chromium du mur si la carte reste au vieux zoom.