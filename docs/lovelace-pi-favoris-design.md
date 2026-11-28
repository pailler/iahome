# Design — 3 favoris en haut de `/lovelace/pi`

Copie canonique : store Project `docs/lovelace-pi-favoris-design.md`.

## Résumé (v2 tuiles carrées)

- **Script** : `node scripts/ha-lovelace-fix-pi-favoris-hero-tiles.mjs`
- **Layout** : grille 3 col. `square: true`, ratio **5:4**, icônes **68 px**, sans `grid_options` sur les cartes
- **Fix régression** : voir `media/lovelace-pi-favoris-broken.png` (pilules + texte qui se chevauchait)
- **Backup** : `\\192.168.1.51\config\.storage\lovelace.lovelace.bak-pi-favoris-*`