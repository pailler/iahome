#!/bin/bash
set -uo pipefail
LOG=/tmp/kiosk-yt-nosleep-proof.log
START=$(date +%s)
: >"$LOG"
for _ in 1 2 3 4; do
  sleep 60
  T=$(date +%s)
  EL=$((T - START))
  PROT=$("${HOME}/bin/kiosk-hourly-is-protected.sh" && echo 1 || echo 0)
  YTURL=$(python3 -c "import json,urllib.request
try:
  tabs=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json',timeout=3))
  for x in tabs:
    if x.get('type')!='page': continue
    u=x.get('url') or ''
    if 'youtube' in u or 'mural-youtube' in u:
      print(u[:100]); break
  else: print('gone')
except Exception: print('cdp_fail')" 2>/dev/null)
  WAYLAND_DISPLAY=wayland-1 grim "/tmp/kiosk-yt-nosleep-${EL}s.png" 2>/dev/null || true
  echo "t=${EL}s prot=${PROT} url=${YTURL}" >>"$LOG"
done
WAYLAND_DISPLAY=wayland-1 grim /tmp/kiosk-yt-nosleep-final.png
cat "$LOG"
ls -la /tmp/kiosk-yt-nosleep-final.png