#!/bin/bash
# Change d'écran HA sans tuer Chromium / Firefox / HDMI.
set -uo pipefail
. "$(dirname "$0")/kiosk-session-env.sh"
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"
LOG="${HOME}/kiosk.log"
PATH_VIEW="${1:-}"
[ -n "$PATH_VIEW" ] || exit 1

kiosk_youtube_bluetooth_reroute() {
  if [ -f "${HOME}/.cache/kiosk-want-bt-bose" ]; then
    python3 "${HOME}/bin/kiosk-bluetooth-bose.py" reroute >>"$LOG" 2>&1 || true
    python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" bt 85 >>"$LOG" 2>&1 || true
  else
    python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" tablet 85 >>"$LOG" 2>&1 || true
  fi
  python3 "${HOME}/bin/kiosk-audio-ensure-playback.py" streams 85 >>"$LOG" 2>&1 || true
  if [ -f "${HOME}/.cache/kiosk-want-bt-bose" ]; then
    echo "navigate-inplace: bt-reroute après lecture $(date)" >>"$LOG"
  fi
}

kiosk_reset_page_scale_if_lovelace() {
  local view="$1"
  case "$view" in
    /lovelace/*)
      python3 "${HOME}/bin/kiosk-chromium-cdp-set-page-scale.py" 1 >>"$LOG" 2>&1 || true
      ;;
  esac
}

kiosk_after_nav_touch_hooks() {
  local view="$1"
  local mur_direct="${2:-}"
  kiosk_reset_page_scale_if_lovelace "$view"
  python3 "${HOME}/bin/kiosk-chromium-cdp-apply-lovelace-columns.py" >>"$LOG" 2>&1 || true
  python3 "${HOME}/bin/kiosk-chromium-cdp-inject-accueil-button.py" >>"$LOG" 2>&1 || true
  python3 "${HOME}/bin/kiosk-chromium-cdp-disable-ha-radar-touch.py" >>"$LOG" 2>&1 || true
  if [ -n "$mur_direct" ]; then
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-external-touch.py" earth.nullschool.net >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/ecranmural ]]; then
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ecranmural-pinch.py" >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/mur-carte-windy ]]; then
    sleep 2
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ha-embedded-iframe-touch.py" embed.windy.com >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/mur-carte-orages ]]; then
    sleep 2
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ha-embedded-iframe-touch.py" map.blitzortung.org >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/mur-carte-vigicrues ]]; then
    sleep 2
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ha-embedded-iframe-touch.py" vigicrues >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/mur-carte-vigilance-* ]]; then
    sleep 2
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ha-embedded-iframe-touch.py" meteofrance >>"$LOG" 2>&1 || true
  elif [[ "$view" == /lovelace/mur-carte-* ]]; then
    sleep 3
    python3 "${HOME}/bin/kiosk-chromium-cdp-enable-ha-radar-touch.py" >>"$LOG" 2>&1 || true
  fi
}
case "$PATH_VIEW" in
  /*) ;;
  *) PATH_VIEW="/${PATH_VIEW}" ;;
esac

HA_BASE="${HA_URL:-http://192.168.1.51:8123}"
HA_BASE="${HA_BASE%/}"

MUR_DIRECT=""
if [ "${KIOSK_MUR_IFRAME_DIRECT:-1}" = "1" ]; then
  # shellcheck source=/dev/null
  [ -r "${HOME}/bin/kiosk-mur-iframe-direct-map.sh" ] && . "${HOME}/bin/kiosk-mur-iframe-direct-map.sh"
  if declare -F mur_direct_url_for_path >/dev/null 2>&1; then
    MUR_DIRECT="$(mur_direct_url_for_path "$PATH_VIEW" 2>/dev/null || true)"
  fi
fi

match_path() {
  local want="$1" cur="$2"
  [ -z "$cur" ] && return 1
  [ "$want" = "$cur" ] && return 0
  case "$cur" in
    "$want"*) return 0 ;;
  esac
  return 1
}

youtube_path_vid() {
  local p="$1"
  VID_EXTRACT="$p" python3 - <<'PY'
import os, re, urllib.parse
raw = os.environ.get("VID_EXTRACT", "")
q = raw.split("?", 1)[1] if "?" in raw else ""
if q:
    v = urllib.parse.parse_qs(q).get("v", [""])[0]
    if len(v) >= 6:
        print(v)
        raise SystemExit(0)
m = re.search(r"[?&]v=([^&]+)", raw)
if m and len(m.group(1)) >= 6:
    print(m.group(1))
    raise SystemExit(0)
m2 = re.search(r"/shorts/([^?&/]+)", raw)
if m2 and len(m2.group(1)) >= 6:
    print(m2.group(1))
PY
}

cdp_live_page_url() {
  python3 - <<'PY' 2>/dev/null || true
import json, urllib.request
try:
    tabs = json.load(urllib.request.urlopen("http://127.0.0.1:9222/json", timeout=2))
except Exception:
    raise SystemExit(1)
for t in tabs:
    if t.get("type") != "page":
        continue
    u = t.get("url") or ""
    if "8123" in u:
        print(u)
        raise SystemExit(0)
raise SystemExit(1)
PY
}

want_youtube=0
[[ "$PATH_VIEW" == *mural-youtube-embed* ]] && want_youtube=1

if [ "$want_youtube" -eq 1 ] && [ "${KIOSK_NAV_FORCE:-0}" != "1" ]; then
  want_vid="$(youtube_path_vid "$PATH_VIEW" 2>/dev/null || true)"
  live_url="$(cdp_live_page_url 2>/dev/null || true)"
  if [ -n "$want_vid" ] && [ -n "$live_url" ]; then
    if echo "$live_url" | grep -qE "mural-youtube-embed.*[?&]v=${want_vid}(&|$|\\?)"; then
      echo "navigate-inplace: déjà youtube v=${want_vid} (cdp) $(date)" >>"$LOG"
      exit 0
    fi
  fi
elif [ "$want_youtube" -eq 1 ] && [ "${KIOSK_NAV_FORCE:-0}" = "1" ]; then
  echo "navigate-inplace: force youtube ${PATH_VIEW} $(date)" >>"$LOG"
else
  cur_path=""
  if cur_path=$("${HOME}/bin/kiosk-chromium-ha-current-path.sh" 2>/dev/null); then
    if match_path "$PATH_VIEW" "$cur_path"; then
      echo "navigate-inplace: déjà ${PATH_VIEW} $(date)" >>"$LOG"
      exit 0
    fi
  fi
fi

url=""
if [[ "$PATH_VIEW" == /local/* ]] && [ -z "$MUR_DIRECT" ]; then
  url="${HA_BASE}${PATH_VIEW}"
  printf '%s\n' "$url" >"${HOME}/.cache/kiosk-last-ha-url"
elif [ -n "$MUR_DIRECT" ]; then
  url="$MUR_DIRECT"
  printf '%s\n' "$url" >"${HOME}/.cache/kiosk-last-ha-url"
  echo "navigate-inplace: mur-direct ${PATH_VIEW} (iframe tactile) $(date)" >>"$LOG"
else
  for try in 1 2 3 4 5; do
    url="$(KIOSK_USE_LEGACY_TOKEN=1 HA_URL="$HA_BASE" KIOSK_PATH="$PATH_VIEW" \
      python3 "${HOME}/bin/ha-kiosk-signed-url.py" 2>>"$LOG")" || url=""
    [[ "$url" == *authSig=* ]] && break
    sleep 2
  done
  [ -z "$url" ] || [[ "$url" != *authSig=* ]] && {
    echo "navigate-inplace: authSig impossible ${PATH_VIEW} $(date)" >>"$LOG"
    exit 1
  }
  printf '%s\n' "$url" >"${HOME}/.cache/kiosk-last-ha-url"
  printf '%s' "$url" >"${HOME}/.cache/kiosk-pending-ha-url"
fi

is_youtube_path=0
if [[ "$PATH_VIEW" == *mural-youtube-embed* ]] || [[ "$url" == *mural-youtube-embed* ]] \
  || [[ "$url" == *youtube.com* ]] || [[ "$url" == *youtu.be* ]]; then
  is_youtube_path=1
fi

if [ "$is_youtube_path" -eq 0 ] && [[ "$PATH_VIEW" == /lovelace/ecranmural ]]; then
  rm -f "${HOME}/.kiosk-youtube-active" "${HOME}/.kiosk-youtube-since"
fi

if "${HOME}/bin/kiosk-ha-browser-active.sh" 2>/dev/null; then
  if [ "$is_youtube_path" -eq 1 ]; then
    "${HOME}/bin/kiosk-youtube-mark-active.sh" "$url" 2>/dev/null || true
  elif [ -n "$MUR_DIRECT" ]; then
    printf '%s\n' "$MUR_DIRECT" >"${HOME}/.kiosk-external-active"
  else
    rm -f "${HOME}/.kiosk-external-active" "${HOME}/.kiosk-youtube-active" "${HOME}/.kiosk-youtube-since"
  fi
  if python3 "${HOME}/bin/kiosk-chromium-cdp-navigate.py" "$url" 2>/dev/null; then
    printf '%s\n' "$PATH_VIEW" >"${HOME}/.kiosk-chromium-ha-path"
    echo "navigate-inplace: cdp ${PATH_VIEW} $(date)" >>"$LOG"
    if [ "$is_youtube_path" -eq 1 ]; then
      KIOSK_YT_PAGE_URL="$url" python3 "${HOME}/bin/kiosk-chromium-cdp-youtube-autoplay.py" >>"$LOG" 2>&1 || true
      python3 "${HOME}/bin/kiosk-chromium-cdp-youtube-keepalive.py" >>"$LOG" 2>&1 || true
      sleep 1
      kiosk_youtube_bluetooth_reroute
    fi
    kiosk_after_nav_touch_hooks "$PATH_VIEW" "$MUR_DIRECT"
    sleep 2
    exit 0
  fi
  if "${HOME}/bin/kiosk-chromium-goto-url.sh" "$url"; then
    printf '%s\n' "$PATH_VIEW" >"${HOME}/.kiosk-chromium-ha-path"
    echo "navigate-inplace: xdotool ${PATH_VIEW} $(date)" >>"$LOG"
    if [ "$is_youtube_path" -eq 1 ]; then
      KIOSK_YT_PAGE_URL="$url" python3 "${HOME}/bin/kiosk-chromium-cdp-youtube-autoplay.py" >>"$LOG" 2>&1 || true
      python3 "${HOME}/bin/kiosk-chromium-cdp-youtube-keepalive.py" >>"$LOG" 2>&1 || true
      sleep 1
      kiosk_youtube_bluetooth_reroute
    fi
    kiosk_after_nav_touch_hooks "$PATH_VIEW" "$MUR_DIRECT"
    sleep 3
    exit 0
  fi
  echo "navigate-inplace: xdotool échec ${PATH_VIEW} $(date)" >>"$LOG"
  exit 1
fi

# Aucun Chromium HA : un seul lancement (sans toucher HDMI).
if [ "${KIOSK_HA_USE_CHROMIUM:-1}" = "1" ]; then
  if KIOSK_CHROMIUM_SKIP_PREKILL=1 "${HOME}/bin/kiosk-ha-chromium.sh" "$url"; then
    printf '%s\n' "$PATH_VIEW" >"${HOME}/.kiosk-chromium-ha-path"
    echo "navigate-inplace: lancement unique ${PATH_VIEW} $(date)" >>"$LOG"
    exit 0
  fi
fi
echo "navigate-inplace: échec final ${PATH_VIEW} $(date)" >>"$LOG"
exit 1