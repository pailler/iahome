# Retour automatique vers ecranmural

Par défaut (**`KIOSK_AUTO_RETURN_ECRANMURAL=0`** dans `~/.config/ha-kiosk.env`) :

- Pas de **retour après 1 h** (`kiosk-ecranmural-idle.timer` inactif en pratique).
- Le **recover** ne force pas `return-ha ecranmural` si l’onglet HA est une **autre vue** (pi, integraciones, etc.).

Toujours actif :

- **Boot** → `start-kiosk-boot` / `ha-kiosk-boot` vers ecranmural.
- **Onglet vide / pas de HA** → recover → `return-ha` ecranmural.
- **Écran blanc sur ecranmural** → reload CDP + finish.

Réactiver le retour auto (idle 1 h + recover vers ecranmural) : `KIOSK_AUTO_RETURN_ECRANMURAL=1`, puis `systemctl --user enable --now kiosk-ecranmural-idle.timer`.