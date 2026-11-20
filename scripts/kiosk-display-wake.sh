#!/bin/bash
# Réveil sortie vidéo sur Pi + Wayfire/XWayland (DPMS souvent absent sur XWAYLAND0).
. "$(dirname "$0")/kiosk-session-env.sh"
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"

xset dpms force on 2>/dev/null || true
xset s reset 2>/dev/null || true
xset s off 2>/dev/null || true
xset -dpms 2>/dev/null || true
vcgencmd display_power 1 2>/dev/null || true

if command -v wlr-randr >/dev/null 2>&1; then
  hdmi=""
  while IFS= read -r line; do
  hdmi="${line%% *}"
  break
  done < <(wlr-randr 2>/dev/null | grep -E '^HDMI-|^DP-' | head -1)
  [ -z "$hdmi" ] && hdmi=HDMI-A-1
  # Ne jamais --off : coupe le rétroéclairage HDMI alors que grim/Chromium restent OK.
  wlr-randr --output "$hdmi" --on 2>/dev/null || true
  if [ "${KIOSK_DISPLAY_WAKE_SOFT:-0}" != "1" ]; then
    wlr-randr --output "$hdmi" --mode 1920x1080 2>/dev/null || true
  fi
fi

xrandr --query 2>/dev/null | sed -n 's/^\([^ ]*\) connected.*/\1/p' | while read -r out; do
  [ -n "$out" ] || continue
  xrandr --output "$out" --auto 2>/dev/null || true
  xrandr --output "$out" --brightness 1 2>/dev/null || true
done