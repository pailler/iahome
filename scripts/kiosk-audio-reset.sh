#!/bin/bash
# Reset audio : tablette locale (haut-parleurs Pi) OU Bose Bluetooth — jamais les deux en même temps.
set -uo pipefail
LOG="${HOME}/kiosk.log"
MODE="${1:-tablet}"
VOL="${2:-85}"
TABLET_SINK="${KIOSK_TABLET_SINK:-${KIOSK_HDMI_SINK:-alsa_output.platform-107c701400.hdmi.hdmi-stereo}}"

case "$MODE" in
  hdmi|mur|local) MODE=tablet ;;
esac

echo "kiosk-audio-reset: mode=$MODE vol=$VOL $(date)" >>"$LOG"
systemctl --user restart pipewire pipewire-pulse wireplumber 2>>"$LOG" || true
sleep 2

if [ "$MODE" = "bt" ] && [ -x "${HOME}/bin/kiosk-bluetooth-bose.py" ]; then
  printf '{"enabled":true,"volume_percent":%s}' "$VOL" | python3 "${HOME}/bin/kiosk-bluetooth-bose.py" apply
  python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" bt "$VOL" 2>/dev/null || true
  python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" streams "$VOL" 2>/dev/null || true
else
  rm -f "${HOME}/.cache/kiosk-want-bt-bose"
  python3 "${HOME}/bin/kiosk-bluetooth-bose.py" disable 2>/dev/null || true
  pactl set-default-sink "$TABLET_SINK" 2>/dev/null || true
  pactl set-sink-mute "$TABLET_SINK" 0 2>/dev/null || true
  pactl set-sink-volume "$TABLET_SINK" "${VOL}%" 2>/dev/null || true
  mapfile -t INS < <(pactl list sink-inputs short 2>/dev/null | awk -F'\t' 'NF>=1 {print $1}')
  for id in "${INS[@]}"; do
    [ -z "$id" ] && continue
    pactl set-sink-input-mute "$id" 0 2>/dev/null || true
    pactl set-sink-input-volume "$id" "100%" 2>/dev/null || true
    pactl move-sink-input "$id" "$TABLET_SINK" 2>/dev/null || true
  done
  python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" tablet "$VOL" 2>/dev/null || true
fi

paplay "/usr/share/sounds/freedesktop/stereo/bell.oga" 2>>"$LOG" || true
python3 "${HOME}/bin/kiosk-chromium-cdp-youtube-autoplay.py" >>"$LOG" 2>&1 || true
exit 0