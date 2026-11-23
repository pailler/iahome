#!/bin/bash
# YouTube ou site web manuel : pas de coupure par la rotation horaire.
set -uo pipefail

if [ -s "${HOME}/.kiosk-youtube-active" ]; then
  exit 0
fi

if [ -x "${HOME}/bin/kiosk-chromium-cdp-current-ha-path.py" ]; then
  _cur="$(python3 "${HOME}/bin/kiosk-chromium-cdp-current-ha-path.py" 2>/dev/null || true)"
  if echo "$_cur" | grep -q 'mural-youtube-embed'; then
    exit 0
  fi
fi

if pgrep -f 'chromium.*chromium-youtube-kiosk' >/dev/null 2>&1; then
  exit 0
fi

for pid in $(pgrep -f '/usr/lib/chromium/chromium ' 2>/dev/null); do
  cmd=$(tr '\0' ' ' </proc/"$pid"/cmdline 2>/dev/null || true)
  [ -z "$cmd" ] && continue
  if echo "$cmd" | grep -qiE 'youtube\.com|youtu\.be|mural-youtube|mur-youtube|youtube-nocookie|mural-youtube-embed|:8765/youtube|/youtube\?v='; then
    exit 0
  fi
done

if [ -f "${HOME}/.kiosk-external-active" ]; then
  url=$(head -1 "${HOME}/.kiosk-external-active" 2>/dev/null || true)
  case "$url" in
    *mural-nas-diaporama*|*mur-diaporama*) exit 1 ;;
    *) exit 0 ;;
  esac
fi

if pgrep -f 'chromium.*chromium-external-kiosk' >/dev/null 2>&1; then
  if [ -f "${HOME}/.kiosk-external-active" ]; then
  url=$(head -1 "${HOME}/.kiosk-external-active" 2>/dev/null || true)
    case "$url" in
      *mural-nas-diaporama*) exit 1 ;;
      *) exit 0 ;;
    esac
  fi
  exit 0
fi

exit 1