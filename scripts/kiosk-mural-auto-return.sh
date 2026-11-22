#!/bin/bash
# KIOSK_AUTO_RETURN_ECRANMURAL=1 pour réactiver le retour auto ecranmural (idle 1h, recover fallback).
. "$(dirname "$0")/kiosk-session-env.sh" 2>/dev/null || true
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
kiosk_auto_return_ecranmural() {
  [ "${KIOSK_AUTO_RETURN_ECRANMURAL:-0}" = "1" ]
}
kiosk_current_ha_path() {
  local raw path
  raw="$(python3 "${HOME}/bin/kiosk-chromium-cdp-current-ha-path.py" 2>/dev/null || true)"
  path="$(echo "$raw" | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d.get("path") or "")' 2>/dev/null || true)"
  printf '%s' "$path"
}