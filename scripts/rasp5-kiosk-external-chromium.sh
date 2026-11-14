#!/bin/bash
# Site web externe (https://…) en Chromium kiosque — évite Firefox blanc / channel error sur Pi 5.
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
url="${1:-}"
[ -n "$url" ] || exit 1

case "$url" in
  http://*|https://*) ;;
  *) echo "external-chromium: URL invalide: $url" >>"$LOG"; exit 1 ;;
esac

if [[ "$url" == *8123* ]]; then
  case "$url" in
    *mural-nas-diaporama*|*mur-diaporama*|*/local/mural-*)
      ;;
    *)
      echo "external-chromium: refus HA $url" >>"$LOG"
      exit 1
      ;;
  esac
fi

export DISPLAY="${DISPLAY:-:0}"
export XAUTHORITY="${XAUTHORITY:-${HOME}/.Xauthority}"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"

CHR_PROFILE="${KIOSK_CHROMIUM_EXTERNAL_PROFILE:-${HOME}/.config/chromium-external-kiosk}"
mkdir -p "$CHR_PROFILE"

command -v chromium >/dev/null 2>&1 || command -v chromium-browser >/dev/null 2>&1 || exit 1
CHR=chromium
command -v chromium >/dev/null 2>&1 || CHR=chromium-browser

# Mêmes options que ha-chromium / YouTube (--disable-gpu provoque FATAL GPU sur Pi 5).
read -r -a CHR_EXTRA <<<"${KIOSK_CHROMIUM_SITE_FLAGS:---ozone-platform=x11 --use-angle=gles --enable-webgl --ignore-gpu-blocklist}"

pkill -f "chromium.*${CHR_PROFILE}" 2>/dev/null || true
pkill -f 'firefox-esr.*kiosk-profile' 2>/dev/null || pkill -x firefox-esr 2>/dev/null || true
sleep 1
if [ "${KIOSK_MUTE_LOCAL:-0}" = "1" ]; then
  pactl set-sink-mute @DEFAULT_SINK@ 1 2>/dev/null || true
else
  pactl set-sink-mute @DEFAULT_SINK@ 0 2>/dev/null || true
fi

printf '%s\n' "$url" >"${HOME}/.kiosk-external-active"
echo "external-chromium: $url $(date)" >>"$LOG"
nohup "$CHR" --user-data-dir="$CHR_PROFILE" --kiosk --no-first-run --no-default-browser-check \
  --disable-session-crashed-bubble --disable-infobars \
  --check-for-update-interval=31536000 \
  "${CHR_EXTRA[@]}" "$url" </dev/null >>"$LOG" 2>&1 &

for _ in $(seq 1 30); do
  pgrep -f "chromium.*${url%%\?*}" >/dev/null 2>&1 || pgrep -x chromium >/dev/null 2>&1 || { sleep 1; continue; }
  exit 0
done
exit 1