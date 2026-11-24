#!/bin/bash
# Réveil HDMI tôt au boot (Wayfire peut être en retard sur wlr-randr).
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
export DISPLAY="${DISPLAY:-:0}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"
export KIOSK_DISPLAY_WAKE_BOOT=1
export KIOSK_DISPLAY_WAKE_SOFT=0

for _ in $(seq 1 90); do
  if [ -S "${XDG_RUNTIME_DIR}/${WAYLAND_DISPLAY}" ]; then
    break
  fi
  sleep 1
done

for _ in 1 2 3 4 5 6 8 10 12 15 20 25 30; do
  "${HOME}/bin/kiosk-display-wake.sh" >>"$LOG" 2>&1 || true
  . "${HOME}/bin/kiosk-wlr-output.sh"
  out="$(kiosk_wlr_output_detect)"
  if kiosk_wlr_output_in_randr "$out" && kiosk_wlr_output_enabled "$out"; then
    echo "display-wake-early: OK ${out} $(date)" >>"$LOG"
    exit 0
  fi
  sleep 2
done
echo "display-wake-early: timeout $(date)" >>"$LOG"
exit 1