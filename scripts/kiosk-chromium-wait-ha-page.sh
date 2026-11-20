#!/bin/bash
# Attend qu’un onglet HA soit chargé (CDP). Usage: wait-ha-page.sh [path] [tries] [sleep_s]
set -uo pipefail
PATH_NEEDLE="${1:-/lovelace/ecranmural}"
TRIES="${2:-60}"
SLEEP_S="${3:-2}"
PY="${HOME}/bin/kiosk-chromium-cdp-ha-page-loaded.py"
command -v python3 >/dev/null 2>&1 || exit 1
[ -x "$PY" ] || PY="$(dirname "$0")/kiosk-chromium-cdp-ha-page-loaded.py"
for _ in $(seq 1 "$TRIES"); do
  if python3 "$PY" "$PATH_NEEDLE" 2>/dev/null | grep -q '"ready": true'; then
    exit 0
  fi
  sleep "$SLEEP_S"
done
exit 1