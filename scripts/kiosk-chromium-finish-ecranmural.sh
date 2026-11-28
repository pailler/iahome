#!/bin/bash
# Après navigation HA : attendre rendu visible, recharger si écran blanc, pinch/scale.
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
PATH_VIEW="${1:-${KIOSK_LOVELACE_PATH:-/lovelace/ecranmural}}"
PY_LOAD="${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py"
PY_RELOAD="${HOME}/bin/kiosk-chromium-cdp-reload-ha-page.py"
page_ok() {
  python3 "$PY_LOAD" "$PATH_VIEW" 2>/dev/null | grep -q '"ready": true'
}
echo "finish-ecranmural: $PATH_VIEW $(date)" >>"$LOG"
uptime_s=$(awk '{print int($1)}' /proc/uptime)
MAX_ATTEMPTS=25
SLEEP_S=2
RELOAD_AT="4 10"
if [ "$uptime_s" -lt 240 ]; then
  MAX_ATTEMPTS=45
  SLEEP_S=3
  RELOAD_AT="22 38"
  echo "finish-ecranmural: grace boot ${uptime_s}s — pas de reload CDP précoce" >>"$LOG"
fi
reloads=0
for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  if page_ok; then
    break
  fi
  for r in $RELOAD_AT; do
    if [ "$attempt" -eq "$r" ]; then
      echo "finish-ecranmural: reload CDP (tentative $attempt)" >>"$LOG"
      python3 "$PY_RELOAD" "$PATH_VIEW" >>"$LOG" 2>&1 || true
      reloads=$((reloads + 1))
    fi
  done
  sleep "$SLEEP_S"
done
if ! page_ok; then
  echo "finish-ecranmural: échec visuel après ${reloads} reload(s) — return-ha" >>"$LOG"
  "${HOME}/bin/kiosk-return-ha.sh" "$PATH_VIEW" >>"$LOG" 2>&1 || true
  sleep 12
  for attempt in $(seq 1 20); do
    page_ok && break
    sleep 2
  done
fi
if ! page_ok; then
  echo "finish-ecranmural: échec final visuel" >>"$LOG"
  return 1 2>/dev/null || exit 1
fi
if [[ "$PATH_VIEW" == /lovelace/* ]]; then
  python3 "${HOME}/bin/kiosk-chromium-cdp-set-page-scale.py" 1 >>"$LOG" 2>&1 || true
  python3 "${HOME}/bin/kiosk-chromium-cdp-apply-lovelace-columns.py" >>"$LOG" 2>&1 || true
fi
if [[ "$PATH_VIEW" == *ecranmural* ]]; then
  python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ecranmural-pinch.py" >>"$LOG" 2>&1 || true
fi
"${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
echo "finish-ecranmural: OK $(date)" >>"$LOG"
exit 0
