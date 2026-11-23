#!/bin/bash
# Retour mur → Chromium HA (fiable) ou Firefox legacy (KIOSK_HA_USE_CHROMIUM=0).
set -uo pipefail
"${HOME}/bin/kiosk-ecranmural-idle-touch.sh" 2>/dev/null || true
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
rm -f "${HOME}/.kiosk-external-active"
if [ -s "${HOME}/.kiosk-youtube-active" ] \
  && [ "${KIOSK_RETURN_HA_FORCE:-0}" != "1" ] \
  && "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null; then
  echo "return-ha: ignoré (lecture YouTube active) $(date)" >>"$LOG"
  exit 0
fi
PATH_VIEW="${1:-${KIOSK_LOVELACE_PATH:-/lovelace/dashboard-principal}}"
case "$PATH_VIEW" in
  /*) ;;
  *) PATH_VIEW="/${PATH_VIEW}" ;;
esac

HA_BASE="${HA_URL:-http://192.168.1.51:8123}"
HA_BASE="${HA_BASE%/}"

if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null \
  && "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null \
  && [ "$PATH_VIEW" = "${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}" ]; then
  echo "return-ha: ignoré (YouTube/site protégé, pas de pkill) $(date)" >>"$LOG"
  exit 0
fi

if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null \
  && ! pgrep -x chromium >/dev/null 2>&1 \
  && [ -s "${HOME}/.kiosk-youtube-active" ]; then
  yt=$(head -1 "${HOME}/.kiosk-youtube-active")
  echo "return-ha: recovery YouTube sans ecranmural $(date)" >>"$LOG"
  exec "${HOME}/bin/kiosk-youtube-chromium.sh" "$yt"
fi

pkill -x chromium 2>/dev/null || true
sleep 0.5
pactl set-sink-mute @DEFAULT_SINK@ 0 2>/dev/null || true

url=""
for try in 1 2 3 4 5; do
  url="$(KIOSK_USE_LEGACY_TOKEN=1 HA_URL="$HA_BASE" KIOSK_PATH="$PATH_VIEW" \
    python3 "${HOME}/bin/ha-kiosk-signed-url.py" 2>>"$LOG")" || url=""
  [[ "$url" == *authSig=* ]] && break
  sleep 2
done
[ -z "$url" ] || [[ "$url" != *authSig=* ]] && {
  echo "return-ha: authSig impossible $(date)" >>"$LOG"
  exit 1
}
printf '%s\n' "$url" >"${HOME}/.cache/kiosk-last-ha-url"

echo "return-ha: $PATH_VIEW $(date)" >>"$LOG"

if [ "${KIOSK_HA_USE_CHROMIUM:-1}" = "1" ]; then
  "${HOME}/bin/kiosk-wait-display-ready.sh" 60 >>"$LOG" 2>&1 || true
  if "${HOME}/bin/kiosk-ha-chromium.sh" "$url"; then
    echo "return-ha: ha-chromium OK $(date)" >>"$LOG"
    exit 0
  fi
  echo "return-ha: ha-chromium échec, repli Firefox $(date)" >>"$LOG"
fi

export KIOSK_LOVELACE_PATH="$PATH_VIEW"
export KIOSK_FORCE_RELAUNCH=1
export DISPLAY="${DISPLAY:-:0}"
export XAUTHORITY="${XAUTHORITY:-${HOME}/.Xauthority}"
"${HOME}/bin/ha-kiosk-legacy.sh" || true
"${HOME}/bin/kiosk-lovelace-nudge.sh" 2>/dev/null || true
echo "return-ha: legacy done $(date)" >>"$LOG"
