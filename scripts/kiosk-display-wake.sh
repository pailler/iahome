#!/bin/bash
# Réveil sortie vidéo mur : DSI tablette (Wayfire) ; HDMI seulement si branché.
. "$(dirname "$0")/kiosk-session-env.sh"
. "$(dirname "$0")/kiosk-wlr-output.sh"
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"

xset dpms force on 2>/dev/null || true
xset s reset 2>/dev/null || true
xset s off 2>/dev/null || true
xset -dpms 2>/dev/null || true
vcgencmd display_power 1 2>/dev/null || true

if command -v wlr-randr >/dev/null 2>&1; then
  out="$(kiosk_wlr_output_detect)"
  if wlr-randr 2>/dev/null | grep -q "^${out} "; then
    wlr-randr --output "$out" --on 2>/dev/null || true
    if [ "${KIOSK_DISPLAY_WAKE_SOFT:-0}" != "1" ] && [ -n "${KIOSK_WLR_MODE:-}" ]; then
      wlr-randr --output "$out" --mode "${KIOSK_WLR_MODE}" 2>/dev/null || true
    elif [ "${KIOSK_DISPLAY_WAKE_SOFT:-0}" != "1" ] && [[ "$out" == HDMI-* ]]; then
      wlr-randr --output "$out" --mode 1920x1080 2>/dev/null || true
    fi
  fi
fi

xrandr --query 2>/dev/null | sed -n 's/^\([^ ]*\) connected.*/\1/p' | while read -r out; do
  [ -n "$out" ] || continue
  xrandr --output "$out" --auto 2>/dev/null || true
  xrandr --output "$out" --brightness 1 2>/dev/null || true
done