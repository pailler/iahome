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
reloads=0
for attempt in $(seq 1 25); do
  if page_ok; then
    break
  fi
  if [ "$attempt" -eq 4 ] || [ "$attempt" -eq 10 ]; then
    echo "finish-ecranmural: reload CDP (tentative $attempt)" >>"$LOG"
    python3 "$PY_RELOAD" "$PATH_VIEW" >>"$LOG" 2>&1 || true
    reloads=$((reloads + 1))
  fi
  sleep 2
done
if ! page_ok; then
  echo "finish-ecranmural: échec visuel après ${reloads} reload(s)" >>"$LOG"
  return 1 2>/dev/null || exit 1
fi
if [[ "$PATH_VIEW" == *ecranmural* ]]; then
  python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ecranmural-pinch.py" >>"$LOG" 2>&1 || true
  python3 "${HOME}/bin/kiosk-chromium-cdp-set-page-scale.py" 1 >>"$LOG" 2>&1 || true
fi
"${HOME}/bin/kiosk-display-wake.sh" 2>/dev/null || true
echo "finish-ecranmural: OK $(date)" >>"$LOG"
exit 0
