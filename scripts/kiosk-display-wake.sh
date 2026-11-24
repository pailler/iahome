#!/bin/bash
# Réveil sortie mur : wlr-randr --on + mode (HDMI-A-1 ou DSI), vcgencmd display_power.
. "$(dirname "$0")/kiosk-session-env.sh"
. "$(dirname "$0")/kiosk-wlr-output.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"

xset dpms force on 2>/dev/null || true
xset s reset 2>/dev/null || true
xset s off 2>/dev/null || true
xset -dpms 2>/dev/null || true
vcgencmd display_power 1 2>/dev/null || true

if ! command -v wlr-randr >/dev/null 2>&1; then
  exit 0
fi

out="$(kiosk_wlr_output_detect)"
mode="${KIOSK_WLR_MODE:-}"
if [ -z "$mode" ] && [[ "$out" == HDMI-* ]]; then
  mode="${KIOSK_WLR_MODE_HDMI:-1024x768}"
fi

apply_mode=0
if [ "${KIOSK_DISPLAY_WAKE_BOOT:-0}" = "1" ] || [ "${KIOSK_DISPLAY_WAKE_SOFT:-0}" != "1" ]; then
  apply_mode=1
fi

for _ in 1 2 3 4 5 6 8 10 12; do
  if kiosk_wlr_output_in_randr "$out"; then
    wlr-randr --output "$out" --on 2>/dev/null || true
    if [ "$apply_mode" -eq 1 ] && [ -n "$mode" ]; then
      wlr-randr --output "$out" --mode "$mode" 2>/dev/null \
        || wlr-randr --output "$out" --custom-mode "$mode" 2>/dev/null \
        || true
    fi
    break
  fi
  sleep 1
  out="$(kiosk_wlr_output_detect)"
done

xrandr --query 2>/dev/null | sed -n 's/^\([^ ]*\) connected.*/\1/p' | while read -r xo; do
  [ -n "$xo" ] || continue
  xrandr --output "$xo" --auto 2>/dev/null || true
  xrandr --output "$xo" --brightness 1 2>/dev/null || true
done