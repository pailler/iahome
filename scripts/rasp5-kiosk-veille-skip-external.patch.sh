#!/bin/bash
# Déprécié : la logique « site externe » est dans bin/ha-veille-watch.sh.
# Ce script ne doit plus être exécuté (l’ancien patch cassait le bloc if/fi).
set -euo pipefail
echo "Rien à faire : ha-veille-watch.sh gère déjà .kiosk-external-active."
exit 0