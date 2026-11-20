#!/bin/bash
# Point d'entrée unique : legacy ou mode moderne (vérifie la page HA si Chromium).
set -euo pipefail
LOCK=/tmp/kiosk-launch.lock
exec 9>"$LOCK"
if [ "${KIOSK_LAUNCH_WAIT:-0}" = "1" ]; then
  flock -w 45 9 || exit 1
else
  flock -n 9 || exit 0
fi

. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"

PATH_VIEW="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"

if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
  if "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null \
    && "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 3 1; then
    exit 0
  fi
  if "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW"; then
    exit 0
  fi
  exit 1
fi

if "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null; then
  "${HOME}/bin/kiosk-prune-extra-firefox.sh" 2>/dev/null || true
  exit 0
fi

if [ "${KIOSK_LEGACY:-0}" = "1" ]; then
  exec "${HOME}/bin/ha-kiosk-legacy.sh"
fi
exec "${HOME}/bin/ha-meteo-kiosk.sh"