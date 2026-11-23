#!/bin/bash
# Après relance Chromium HA : Wayfire + focus + finition ecranmural.
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
[ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ] || exit 0
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"
"${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
"${HOME}/bin/kiosk-wayfire-window-rules.sh" 2>/dev/null || true
for _ in 1 2 3 4 5 6 8 10 12 15; do
  pgrep -f "chromium.*type=renderer" >/dev/null 2>&1 && break
  sleep 1
done
if command -v wtype >/dev/null 2>&1; then
  wtype -M super -k Up 2>/dev/null || wtype -M logo -k Up 2>/dev/null || true
  sleep 0.3
  wtype -k F11 2>/dev/null || true
fi
UPTIME_S=$(awk '{print int($1)}' /proc/uptime)
if [ -f /tmp/kiosk-boot-in-progress ] || pgrep -f start-kiosk-boot\\.sh >/dev/null 2>&1; then
  echo "postlaunch: boot kiosque en cours — skip finish-ecranmural $(date)" >>"${HOME}/kiosk.log" 2>&1
  exit 0
fi
if [ -s "${HOME}/.kiosk-youtube-active" ]; then
  echo "postlaunch: lecture YouTube — skip finish $(date)" >>"${HOME}/kiosk.log" 2>&1
  exit 0
fi
. "$(dirname "$0")/kiosk-mural-auto-return.sh"
HOME_PATH="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"
PATH_VIEW="$HOME_PATH"
BOOT_WINDOW=0
[ "$UPTIME_S" -lt 600 ] && BOOT_WINDOW=1
CUR="$(kiosk_current_ha_path)"
if [ "$BOOT_WINDOW" -eq 1 ]; then
  PATH_VIEW="$HOME_PATH"
  if [ -z "$CUR" ]; then
    for _ in 1 2 3 4 5 6 8 10 12 15 18 20; do
      sleep 1
      CUR="$(kiosk_current_ha_path)"
      [ -n "$CUR" ] && break
    done
  fi
elif [ -n "$CUR" ]; then
  PATH_VIEW="$CUR"
elif ! kiosk_auto_return_ecranmural; then
  echo "postlaunch: pas d’onglet HA — skip finish $(date)" >>"${HOME}/kiosk.log" 2>&1
  exit 0
fi
"${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$PATH_VIEW" || true
exit 0
