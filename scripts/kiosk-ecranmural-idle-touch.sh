#!/bin/bash
# Réinitialise le délai avant retour automatique → /lovelace/ecranmural.
set -uo pipefail
STATE="${HOME}/.kiosk-ecranmural-idle-since"
date +%s >"$STATE"