#!/bin/bash
# Active WebGL (floor3d-card) sur le kiosque HA Chromium du Pi — à exécuter sur rasp5.
# Requiert aussi que ~/bin/kiosk-ha-chromium.sh source ~/.config/ha-kiosk.env (sinon les flags sont ignorés).
set -euo pipefail
CONF="${HOME}/.config/ha-kiosk.env"
FLAGS='--ozone-platform=x11 --use-angle=gles --enable-webgl --ignore-gpu-blocklist'
if [ ! -f "$CONF" ]; then
  echo "Missing $CONF"
  exit 1
fi
if grep -q '^KIOSK_CHROMIUM_HA_FLAGS=' "$CONF"; then
  sed -i "s|^KIOSK_CHROMIUM_HA_FLAGS=.*|KIOSK_CHROMIUM_HA_FLAGS=\"$FLAGS\"|" "$CONF"
else
  echo "KIOSK_CHROMIUM_HA_FLAGS=\"$FLAGS\"" >>"$CONF"
fi
grep KIOSK_CHROMIUM_HA_FLAGS "$CONF"