#!/bin/bash
# Sortie Wayland mur (wlr-randr) : tablette DSI, pas le HDMI TV.
. "$(dirname "$0")/kiosk-session-env.sh" 2>/dev/null || true
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
KIOSK_WLR_OUTPUT_DEFAULT="${KIOSK_WLR_OUTPUT:-DSI-1}"

kiosk_wlr_output_detect() {
  local name
  if [ -n "${KIOSK_WLR_OUTPUT:-}" ] && wlr-randr 2>/dev/null | grep -q "^${KIOSK_WLR_OUTPUT} "; then
    printf '%s' "$KIOSK_WLR_OUTPUT"
    return 0
  fi
  while IFS= read -r name; do
    case "$name" in
      NOOP-*|HEADLESS-*|"") continue ;;
      DSI-*) printf '%s' "$name"; return 0 ;;
    esac
  done < <(wlr-randr 2>/dev/null | awk '/^[^ ][^ ]*/ {print $1}')
  while IFS= read -r name; do
    case "$name" in
      NOOP-*|HEADLESS-*|"") continue ;;
      HDMI-*|DP-*)
        if wlr-randr 2>/dev/null | awk -v o="$name" '$1==o{found=1} found && /^  Enabled:/{print $2; exit}' | grep -qi yes; then
          printf '%s' "$name"
          return 0
        fi
        ;;
    esac
  done < <(wlr-randr 2>/dev/null | awk '/^[^ ][^ ]*/ {print $1}')
  printf '%s' "$KIOSK_WLR_OUTPUT_DEFAULT"
}

kiosk_wlr_output_enabled() {
  local out="$1"
  [ -z "$out" ] && return 1
  wlr-randr 2>/dev/null | awk -v o="$out" '
    $1==o {found=1}
    found && /^  Enabled:/ {print $2; exit}
  ' | grep -qi yes
}
