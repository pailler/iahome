#!/bin/bash
# Appui long écran → tableau mural (tous contenus kiosque).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
HOME_PATH="${1:-${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}}"
LOCK="${HOME}/.kiosk-longpress-lock"

now=$(date +%s)
if [ -f "$LOCK" ]; then
  last=$(tr -d '\r\n ' <"$LOCK" 2>/dev/null || echo 0)
  [ "$((now - last))" -lt 2 ] && exit 0
fi
echo "$now" >"$LOCK"

rm -f "${HOME}/.kiosk-external-active"
if "${HOME}/bin/kiosk-return-ha.sh" "$HOME_PATH"; then
  "${HOME}/bin/kiosk-ecranmural-idle-touch.sh" 2>/dev/null || true
  echo "longpress: retour ${HOME_PATH} $(date)" >>"$LOG"
else
  echo "longpress: échec return-ha ${HOME_PATH} $(date)" >>"$LOG"
fi