#!/bin/bash
# Attend Wayland + X11 (ozone-platform=x11) avant de lancer Chromium.
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
export XAUTHORITY="${XAUTHORITY:-${HOME}/.Xauthority}"

MAX="${1:-120}"
need_x11=0
case "${KIOSK_CHROMIUM_HA_FLAGS:-}" in
  *ozone-platform=x11*) need_x11=1 ;;
esac

for i in $(seq 1 "$MAX"); do
  wl_ok=0
  wl="${WAYLAND_DISPLAY:-wayland-1}"
  [ -z "$wl" ] && wl=wayland-1
  xdg="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
  [ -n "$wl" ] && [ -S "${xdg}/${wl}" ] && wl_ok=1

  x_ok=1
  if [ "$need_x11" -eq 1 ]; then
    x_ok=0
    if [ -S /tmp/.X11-unix/X0 ] && command -v xset >/dev/null 2>&1; then
      DISPLAY="${DISPLAY:-:0}" xset q >/dev/null 2>&1 && x_ok=1
    fi
  fi

  if [ "$wl_ok" -eq 1 ] && [ "$x_ok" -eq 1 ]; then
    exit 0
  fi
  sleep 1
done
echo "kiosk-wait-display: timeout ${MAX}s" >&2
exit 1