#!/bin/bash
# Un seul lancement kiosque par session ; Chromium HA doit afficher ecranmural (CDP), pas seulement le process.
set -euo pipefail
LOCK=/tmp/start-kiosk-boot.lock
exec 9>"$LOCK"
flock -n 9 || exit 0

LOG="${HOME}/kiosk.log"
if [ -f "$LOG" ] && grep -q $'\0' "$LOG" 2>/dev/null; then
  mv -f "$LOG" "${LOG}.bak.$(date +%s)" 2>/dev/null || true
fi
exec >>"$LOG" 2>&1
echo "=== start-kiosk-boot $(date) ==="
BOOT_FLAG=/tmp/kiosk-boot-in-progress
touch "$BOOT_FLAG"
trap 'rm -f "$BOOT_FLAG"' EXIT

. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"

PATH_VIEW="${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}"

STAMP="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/kiosk-boot-once"
if [ -f "$STAMP" ]; then
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
    if "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 15 2; then
      "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$PATH_VIEW" || true
      echo "kiosque déjà initialisé cette session (page HA OK)"
      exit 0
    fi
    echo "stamp présent mais page HA absente — correction"
    rm -f "$STAMP"
  else
    echo "kiosque déjà initialisé cette session"
    exit 0
  fi
fi

HA_BASE="${HA_URL:-http://192.168.1.51:8123}"
HA_BASE="${HA_BASE%/}"

"${HOME}/bin/kiosk-display-wake-early.sh" 2>/dev/null &
KIOSK_DISPLAY_WAKE_BOOT=1 KIOSK_DISPLAY_WAKE_SOFT=0 "${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
if ! "${HOME}/bin/kiosk-wait-display-ready.sh" 120; then
  echo "affichage Wayland/X11 pas prêt après 120s"
  exit 1
fi
BOOT_UPTIME=$(awk '{print int($1)}' /proc/uptime)
echo "boot display OK uptime=${BOOT_UPTIME}s $(date)"

chromium_ha_ready() {
  [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ] || return 1
  "${HOME}/bin/kiosk-ha-browser-active.sh" || return 1
  "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 2 1
}

if chromium_ha_ready; then
  echo "Chromium kiosque + page HA déjà prêts"
  "${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
  touch "$STAMP"
  exit 0
fi

if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ] && "${HOME}/bin/kiosk-ha-browser-active.sh"; then
  echo "Chromium actif mais page blanche — relance return-ha"
  "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" || true
elif [ "${KIOSK_HA_USE_CHROMIUM:-0}" != "1" ] && "${HOME}/bin/kiosk-browser-active.sh"; then
  echo "Firefox déjà actif"
  "${HOME}/bin/kiosk-prune-extra-firefox.sh" 2>/dev/null || true
  "${HOME}/bin/kiosk-ensure-ha-url.sh" 2>/dev/null || true
  touch "$STAMP"
  exit 0
fi

if pgrep -f "ha-kiosk-legacy\\.sh" >/dev/null 2>&1; then
  echo "ha-kiosk-legacy déjà en cours — attente"
  for _ in $(seq 1 90); do
    if chromium_ha_ready; then
      touch "$STAMP"
      exit 0
    fi
    if [ "${KIOSK_HA_USE_CHROMIUM:-0}" != "1" ] && "${HOME}/bin/kiosk-browser-active.sh"; then
      touch "$STAMP"
      exit 0
    fi
    sleep 2
  done
fi

for _ in $(seq 1 45); do
  code="$(curl -o /dev/null -sS --max-time 4 -w "%{http_code}" "${HA_BASE}/" 2>/dev/null)" || code=0
  case "$code" in
    200|301|302|401|404) echo "HA joignable ($code)"; break ;;
  esac
  sleep 2
done

pkill -x onboard 2>/dev/null || true

if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
  pkill -f 'firefox-esr.*kiosk-profile' 2>/dev/null || true
  for boot_try in 1 2 3; do
  "${HOME}/bin/kiosk-wait-display-ready.sh" 30 >>"$LOG" 2>&1 || sleep 5
  if "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW"; then
    break
  fi
  echo "return-ha boot tentative ${boot_try} échouée $(date)"
  sleep 5
  done
elif [ "${KIOSK_LEGACY:-0}" = "1" ]; then
  if ! pgrep -f "ha-kiosk-legacy\\.sh" >/dev/null 2>&1; then
    nohup "${HOME}/bin/ha-kiosk-legacy.sh" </dev/null >>"$LOG" 2>&1 &
  fi
else
  nohup "${HOME}/bin/ha-meteo-kiosk.sh" </dev/null >>"$LOG" 2>&1 &
fi

for _ in $(seq 1 90); do
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
    if ! "${HOME}/bin/kiosk-ha-browser-active.sh"; then
      sleep 2
      continue
    fi
    if ! "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 25 2; then
      echo "page HA pas prête — retry return-ha"
      "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" || true
      sleep 3
      continue
    fi
  elif ! "${HOME}/bin/kiosk-browser-active.sh"; then
    sleep 2
    continue
  fi
  sleep 4
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
    "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 30 2 || continue
  fi
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" != "1" ] && [ -x "${HOME}/bin/kiosk-prune-extra-firefox.sh" ]; then
    "${HOME}/bin/kiosk-prune-extra-firefox.sh" || true
    sleep 1
  fi
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
    if ! "${HOME}/bin/kiosk-chromium-finish-ecranmural.sh" "$PATH_VIEW"; then
      echo "finish-ecranmural échoué — retry loop"
      continue
    fi
  fi
  echo "kiosque OK (page HA chargée + visuel)"
  touch "$STAMP"
  "${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
  if [ "${KIOSK_HA_USE_CHROMIUM:-0}" = "1" ]; then
    (
      sleep 90
      if [ "${KIOSK_AUTO_RETURN_ECRANMURAL:-0}" = "1" ]; then
        if ! "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 4 2; then
          echo "vérif post-boot: page absente — return-ha $(date)"
          "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" || true
        fi
      else
        . "${HOME}/bin/kiosk-mural-auto-return.sh"
        cur="$(kiosk_current_ha_path)"
        if [ -z "$cur" ] || [ "$cur" = "$PATH_VIEW" ]; then
          if ! "${HOME}/bin/kiosk-chromium-wait-ha-page.sh" "$PATH_VIEW" 4 2; then
            echo "vérif post-boot: ecranmural absent — return-ha $(date)"
            "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" || true
          fi
        fi
      fi
    ) &
  else
    (
      sleep 45
      "${HOME}/bin/kiosk-ensure-ha-url.sh" 2>/dev/null || true
    ) &
  fi
  exit 0
done

echo "échec final kiosque (page HA non chargée)"
exit 1