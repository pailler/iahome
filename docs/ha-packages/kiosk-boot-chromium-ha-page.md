# Boot kiosque — page HA obligatoire (CDP)

**Symptôme** : Chromium démarré (`chromium-ha-kiosk`) mais **écran blanc** : l’URL est dans la ligne de commande alors que l’onglet CDP est vide.

**Correctif** : `start-kiosk-boot.sh` et `kiosk-launch.sh` attendent `kiosk-chromium-wait-ha-page.sh` (CDP port 9222, chemin `/lovelace/ecranmural`) avant de marquer le boot OK. Vérification différée à +90 s.

**Service** : `ha-kiosk-boot.service` → `~/bin/start-kiosk-boot.sh` (pas `chromium-ha-kiosk.service`).