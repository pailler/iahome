#!/bin/bash
# Rétablit l'affichage si HDMI on mais Chromium mort/onglet vide (sans wlr-randr --off).
# Ne ramène pas ecranmural si l'utilisateur est sur une autre vue HA (KIOSK_AUTO_RETURN_ECRANMURAL=0).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
. "$(dirname "$0")/kiosk-mural-auto-return.sh"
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

if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null; then
  exit 0
fi
if [ -s "${HOME}/.kiosk-youtube-active" ]; then
  exit 0
fi

HOME_PATH="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"
CURRENT="$(kiosk_current_ha_path)"
if [[ "$CURRENT" == *mural-youtube-embed* ]]; then
  echo "$(date '+%F %T') recover: skip (lecture YouTube)" >>"$LOG"
  exit 0
fi

try_recover_path() {
  local path="$1"
  [ -z "$path" ] && return 1
  if [[ "$path" == *mural-youtube-embed* ]] || [[ "$path" == *youtube* ]]; then
    return 0
  fi
  if ! "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null; then
    return 1
  fi
  if [ ! -x "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" ]; then
    return 1
  fi
  if python3 "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" "$path" 2>/dev/null | grep -q '"ready": true'; then
    if [[ "$path" == *ecranmural* ]]; then
      "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$path" >>"$LOG" 2>&1 || true
    fi
    return 0
  fi
  echo "$(date '+%F %T') recover: écran blanc sur ${path} → reload CDP" >>"$LOG"
  python3 "${HOME}/bin/kiosk-chromium-cdp-reload-ha-page.py" "$path" >>"$LOG" 2>&1 || true
  sleep 8
  if python3 "${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py" "$path" 2>/dev/null | grep -q '"ready": true'; then
    if [[ "$path" == *ecranmural* ]]; then
      "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$path" >>"$LOG" 2>&1 || true
    fi
    return 0
  fi
  return 1
}

if [ -n "$CURRENT" ] && [ "$CURRENT" != "$HOME_PATH" ] && ! kiosk_auto_return_ecranmural; then
  echo "$(date '+%F %T') recover: vue utilisateur ${CURRENT} — pas de return-ha ecranmural" >>"$LOG"
  try_recover_path "$CURRENT" && exit 0
  echo "$(date '+%F %T') recover: vue ${CURRENT} toujours KO — laisser l'utilisateur / HA" >>"$LOG"
  exit 0
fi

TARGET="$HOME_PATH"
[ -n "$CURRENT" ] && TARGET="$CURRENT"

if try_recover_path "$TARGET"; then
  exit 0
fi

if [ -z "$CURRENT" ] || [ "$CURRENT" = "$HOME_PATH" ] || kiosk_auto_return_ecranmural; then
  echo "$(date '+%F %T') recover: return-ha ecranmural (kiosk cassé ou auto-return)" >>"$LOG"
  "${HOME}/bin/kiosk-return-ha.sh" "$HOME_PATH" >>"$LOG" 2>&1
else
  echo "$(date '+%F %T') recover: skip return-ha (autre vue)" >>"$LOG"
fi