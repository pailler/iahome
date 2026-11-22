#!/bin/bash
# Retour automatique tableau mural après KIOSK_ECRANMURAL_IDLE_SEC (défaut 3600).
# Désactivé par défaut : KIOSK_AUTO_RETURN_ECRANMURAL=0 (mettre 1 pour réactiver le retour 1h).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"

if [ "${KIOSK_AUTO_RETURN_ECRANMURAL:-0}" != "1" ]; then
  exit 0
fi

DELAY="${KIOSK_ECRANMURAL_IDLE_SEC:-3600}"
STATE="${HOME}/.kiosk-ecranmural-idle-since"
LOG="${HOME}/kiosk.log"
HOME_PATH="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"

[ "$DELAY" -ge 3600 ] || DELAY=3600

if [ -f "${HOME}/.kiosk-veille-active" ]; then
  exit 0
fi

now=$(date +%s)
if [ ! -f "$STATE" ]; then
  echo "$now" >"$STATE"
  exit 0
fi

since=$(tr -d '\r\n ' <"$STATE" 2>/dev/null || echo 0)
case "$since" in
  ''|*[!0-9]*) since=$now; echo "$now" >"$STATE"; exit 0 ;;
esac

elapsed=$((now - since))
[ "$elapsed" -lt "$DELAY" ] && exit 0

if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null; then
  echo "$now" >"$STATE"
  echo "ecranmural-idle: skip (YouTube/site protégé) après ${elapsed}s $(date)" >>"$LOG"
  exit 0
fi

rm -f "${HOME}/.kiosk-external-active"
if "${HOME}/bin/kiosk-ha-navigate-inplace.sh" "$HOME_PATH"; then
  "${HOME}/bin/kiosk-ecranmural-idle-touch.sh" || true
  echo "ecranmural-idle: retour ${HOME_PATH} après ${elapsed}s (délai=${DELAY}s) $(date)" >>"$LOG"
else
  echo "ecranmural-idle: échec inplace ${HOME_PATH} après ${elapsed}s $(date)" >>"$LOG"
fi