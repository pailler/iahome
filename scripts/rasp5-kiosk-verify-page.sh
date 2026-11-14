#!/bin/bash
# Sur rasp5 : screenshot plein écran + URL Chromium active (après navigation).
set -uo pipefail
OUT="${1:-/tmp/kiosk-verify.png}"
export DISPLAY="${DISPLAY:-:0}"
export XAUTHORITY="${XAUTHORITY:-${HOME}/.Xauthority}"
sleep "${KIOSK_VERIFY_WAIT:-28}"
url=""
for pid in $(pgrep -x chromium 2>/dev/null); do
  cmd="$(tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null || true)"
  if [[ "$cmd" == *8123* ]]; then
  url="$(python3 - <<'PY'
import sys
cmd = sys.stdin.read()
for part in cmd.split():
    if "8123" in part and part.startswith("http"):
        print(part)
        break
PY
<<<"$cmd")"
    [ -n "$url" ] && break
  fi
done
. "$(dirname "$0")/kiosk-session-env.sh" 2>/dev/null || true
[ -r "${HOME}/.config/ha-kiosk.env" ] && . "${HOME}/.config/ha-kiosk.env"
export WAYLAND_DISPLAY="${WAYLAND_DISPLAY:-wayland-1}"
export DISPLAY="${DISPLAY:-:0}"
if command -v grim >/dev/null 2>&1; then
  grim "$OUT" 2>/dev/null || true
elif command -v scrot >/dev/null 2>&1; then
  scrot "$OUT" 2>/dev/null || true
elif command -v import >/dev/null 2>&1; then
  import -window root "$OUT" 2>/dev/null || true
fi
sz=0
[ -f "$OUT" ] && sz=$(stat -c%s "$OUT" 2>/dev/null || echo 0)
echo "url=$url"
echo "screenshot=$OUT"
echo "bytes=$sz"