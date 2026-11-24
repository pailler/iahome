#!/bin/bash
# Sortie Wayland mur : HDMI-A-1 (écran mur) ou DSI tablette selon ha-kiosk.env + DRM.
. "$(dirname "$0")/kiosk-session-env.sh" 2>/dev/null || true
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
KIOSK_WLR_OUTPUT_DEFAULT="${KIOSK_WLR_OUTPUT:-HDMI-A-1}"

kiosk_wlr_drm_connected() {
  local out="$1"
  local st
  [ -z "$out" ] && return 1
  for base in card1 card0; do
    st="$(cat "/sys/class/drm/${base}-${out}/status" 2>/dev/null || true)"
    [ "$st" = "connected" ] && return 0
  done
  return 1
}

kiosk_wlr_output_in_randr() {
  local out="$1"
  [ -z "$out" ] && return 1
  wlr-randr 2>/dev/null | grep -q "^${out} "
}

kiosk_wlr_output_enabled() {
  local out="$1"
  [ -z "$out" ] && return 1
  wlr-randr 2>/dev/null | awk -v o="$out" '
    $1==o {found=1}
    found && /^  Enabled:/ {print $2; exit}
  ' | grep -qi yes
}

kiosk_wlr_output_detect() {
  local name pref="${KIOSK_WLR_OUTPUT:-}"

  if [ -n "$pref" ]; then
    if kiosk_wlr_drm_connected "$pref" || kiosk_wlr_output_in_randr "$pref"; then
      printf '%s' "$pref"
      return 0
    fi
  fi

  if [[ "$pref" == HDMI-* ]] || [ "${KIOSK_WLR_PREFER_HDMI:-0}" = "1" ]; then
    for name in HDMI-A-1 HDMI-A-2 DP-1 DP-2; do
      if kiosk_wlr_drm_connected "$name" && kiosk_wlr_output_in_randr "$name"; then
        printf '%s' "$name"
        return 0
      fi
    done
    while IFS= read -r name; do
      case "$name" in
        HDMI-*|DP-*)
          if kiosk_wlr_output_enabled "$name"; then
            printf '%s' "$name"
            return 0
          fi
          ;;
      esac
    done < <(wlr-randr 2>/dev/null | awk '/^[^ ][^ ]*/ {print $1}')
  fi

  while IFS= read -r name; do
    case "$name" in
      NOOP-*|HEADLESS-*|"") continue ;;
      DSI-*)
        if kiosk_wlr_drm_connected "$name" || kiosk_wlr_output_enabled "$name"; then
          printf '%s' "$name"
          return 0
        fi
        ;;
    esac
  done < <(wlr-randr 2>/dev/null | awk '/^[^ ][^ ]*/ {print $1}')

  while IFS= read -r name; do
    case "$name" in
      NOOP-*|HEADLESS-*|"") continue ;;
      HDMI-*|DP-*)
        if kiosk_wlr_drm_connected "$name" || kiosk_wlr_output_enabled "$name"; then
          printf '%s' "$name"
          return 0
        fi
        ;;
    esac
  done < <(wlr-randr 2>/dev/null | awk '/^[^ ][^ ]*/ {print $1}')

  printf '%s' "$KIOSK_WLR_OUTPUT_DEFAULT"
}
