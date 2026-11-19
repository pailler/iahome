#!/bin/bash
# Navigateur kiosque HA actif (Firefox kiosk-profile ou Chromium chromium-ha-kiosk).
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
  pgrep -f 'chromium.*chromium-ha-kiosk' >/dev/null 2>&1 && exit 0
  pgrep -f 'user-data-dir=.*/chromium-ha-kiosk' >/dev/null 2>&1 && exit 0
  if [ -s "${HOME}/.kiosk-youtube-active" ] && pgrep -x chromium >/dev/null 2>&1; then
    exit 0
  fi
  pgrep -f 'chromium.*chromium-youtube-kiosk' >/dev/null 2>&1 && exit 0
  exit 1
fi
"${HOME}/bin/kiosk-list-main-firefox.sh" 2>/dev/null | grep -q . && exit 0
pgrep -f 'chromium.*chromium-ha-kiosk' >/dev/null 2>&1 && exit 0
pgrep -f 'chromium.*8123' >/dev/null 2>&1 && exit 0
exit 1
