#!/bin/bash
# Mur kiosque : DPMS/xset + HDMI on sans reset mode (évite flash noir pendant YouTube).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
[ "${KIOSK_MURAL_KEEP_AWAKE:-1}" = "0" ] && exit 0
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"
KIOSK_DISPLAY_WAKE_SOFT=1 exec "${HOME}/bin/kiosk-display-wake.sh"