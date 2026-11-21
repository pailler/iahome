#!/bin/bash
# Rétablit l'affichage si HDMI on mais Chromium mort/onglet vide (sans wlr-randr --off).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk-recover.log"
exec 8>/tmp/kiosk-chromium-mural-recover.lock
flock -n 8 || exit 0

export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"

hdmi_on=1
if command -v wlr-randr >/dev/null 2>&1; then
  wlr-randr 2>/dev/null | grep -E '^HDMI-|^DP-' | head -1 | grep -qi 'Disabled' && hdmi_on=0
fi
[ "$hdmi_on" -eq 0 ] && KIOSK_DISPLAY_WAKE_SOFT=1 "${HOME}/bin/kiosk-mural-keep-display-awake.sh" 2>/dev/null || true

PATH_VIEW="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"
if "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null; then
  if [ -x "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" ]; then
    if python3 "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" "$PATH_VIEW" 2>/dev/null | grep -q '"ready": true'; then
      "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$PATH_VIEW" >>"$LOG" 2>&1 || true
      exit 0
    fi
    echo "$(date '+%F %T') recover: écran blanc (CDP) → reload/return-ha" >>"$LOG"
    python3 "${HOME}/bin/kiosk-chromium-cdp-reload-ha-page.py" "$PATH_VIEW" >>"$LOG" 2>&1 || true
    sleep 8
    if python3 "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" "$PATH_VIEW" 2>/dev/null | grep -q '"ready": true'; then
      "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$PATH_VIEW" >>"$LOG" 2>&1 || true
      exit 0
    fi
  fi
fi

if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null && [ -s "${HOME}/.kiosk-youtube-active" ]; then
  yt=$(head -1 "${HOME}/.kiosk-youtube-active")
  echo "$(date '+%F %T') recover: relance YouTube protégé" >>"$LOG"
  "${HOME}/bin/kiosk-youtube-chromium.sh" "$yt" >>"$LOG" 2>&1 && exit 0
fi

echo "$(date '+%F %T') recover: return-ha ecranmural" >>"$LOG"
PATH_VIEW="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"
"${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" >>"$LOG" 2>&1