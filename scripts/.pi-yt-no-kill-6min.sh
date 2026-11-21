#!/bin/bash
set -uo pipefail
LOG=/tmp/kiosk-yt-no-checkfirefox-proof.log
echo "=== $(date '+%F %T %Z') proof start ===" | tee -a "$LOG"
/home/rasp5/bin/kiosk-return-ha.sh /lovelace/ecranmural
sleep 12
/home/rasp5/bin/kiosk-youtube-chromium.sh "https://www.youtube.com/watch?v=jNQXAC9IVRw"
sleep 8
START=$(date +%s)
for i in 1 2 3 4 5 6; do
  sleep 60
  EL=$(( $(date +%s) - START ))
  N=$(grep -c "return-ha: /lovelace/ecranmural" /home/rasp5/kiosk.log 2>/dev/null || echo 0)
  CHR=$(pgrep -c chromium 2>/dev/null || echo 0)
  wayland_on=$(wlr-randr 2>/dev/null | head -3 | grep -ci enabled || echo 1)
  echo "$(date '+%F %T') t=${EL}s chromium=${CHR} return-ha_count_log=${N} hdmi_enabled=${wayland_on}" | tee -a "$LOG"
done
WAYLAND_DISPLAY=wayland-1 grim /tmp/kiosk-yt-no-checkfirefox-proof.png
sz=$(stat -c%s /tmp/kiosk-yt-no-checkfirefox-proof.png 2>/dev/null || echo 0)
echo "$(date '+%F %T') grim_bytes=${sz}" | tee -a "$LOG"
grep "return-ha: /lovelace" /home/rasp5/kiosk.log | tail -3 | tee -a "$LOG"
systemctl is-enabled check-firefox.timer 2>&1 | tee -a "$LOG"