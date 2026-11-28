# Design — 3 favoris en haut de `/lovelace/pi`

**Restauré 2026-11-28** — backup `bak-pi-favoris-20261128-193810`. Voir store Project pour le détail.

Copie canonique : store Project `docs/lovelace-pi-favoris-design.md`.

## Résumé (v2 tuiles carrées)

- **Script** : `node scripts/ha-lovelace-fix-pi-favoris-hero-tiles.mjs`
- **Layout** : grille 3 col., ratio **4:5**, min-height **168px**, icônes **92 px** (~46 % hauteur tuile)
- **Fix régression** : voir `media/lovelace-pi-favoris-broken.png` (pilules + texte qui se chevauchait)
- **Backup** : `\\192.168.1.51\config\.storage\lovelace.lovelace.bak-pi-favoris-*`