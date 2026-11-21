#!/bin/bash
# Reboot si utilisation RAM > seuil (MemAvailable / MemTotal sur /proc/meminfo).
set -uo pipefail
# shellcheck source=kiosk-session-env.sh
. "$(dirname "$0")/kiosk-session-env.sh"

LOG="${HOME}/ram-reboot-watch.log"
LOCK=/tmp/kiosk-ram-reboot-watch.lock
CONF="${HOME}/.config/ha-kiosk.env"
[ -r "$CONF" ] && . "$CONF"

if [ "${KIOSK_RAM_REBOOT_DISABLED:-0}" = "1" ]; then
  exit 0
fi
if "${HOME}/bin/kiosk-hourly-is-protected.sh" 2>/dev/null; then
  exit 0
fi

THRESHOLD="${KIOSK_RAM_REBOOT_PCT:-80}"
GRACE="${KIOSK_RAM_REBOOT_GRACE_SEC:-300}"
REBOOT_COOLDOWN="${KIOSK_RAM_REBOOT_COOLDOWN_SEC:-600}"

exec 9>"$LOCK"
flock -n 9 || exit 0

log() { echo "$(date '+%F %T %Z') $*" >>"$LOG"; }

uptime_s=$(awk '{print int($1)}' /proc/uptime)
if [ "$uptime_s" -lt "$GRACE" ]; then
  log "grace boot ${uptime_s}s/${GRACE}s — skip"
  exit 0
fi

mem_avail=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)
mem_total=$(awk '/MemTotal:/ {print $2}' /proc/meminfo)
[ -z "$mem_avail" ] || [ -z "$mem_total" ] || [ "$mem_total" -le 0 ] && exit 0

used_pct=$(( (mem_total - mem_avail) * 100 / mem_total ))

if [ "$used_pct" -lt "$THRESHOLD" ]; then
  exit 0
fi

stamp="${HOME}/.kiosk-ram-reboot-last"
now=$(date +%s)
if [ -f "$stamp" ]; then
  last=$(tr -d '\r\n ' <"$stamp" 2>/dev/null || echo 0)
  [ "$last" -gt 0 ] 2>/dev/null && [ $((now - last)) -lt "$REBOOT_COOLDOWN" ] && exit 0
fi

log "RAM utilisée ${used_pct}% (seuil ${THRESHOLD}%, avail=${mem_avail}kB total=${mem_total}kB) → Login1 reboot"
if [ "${KIOSK_RAM_REBOOT_DRY_RUN:-0}" = "1" ]; then
  log "dry-run: reboot annulé (KIOSK_RAM_REBOOT_DRY_RUN=1)"
  exit 0
fi
echo "$now" >"$stamp"
sync 2>/dev/null || true
if loginctl reboot 2>>"$LOG"; then
  exit 0
fi
if busctl call org.freedesktop.login1 /org/freedesktop/login1 \
  org.freedesktop.login1.Manager Reboot b true >>"$LOG" 2>&1; then
  exit 0
fi
if command -v sudo >/dev/null 2>&1 && sudo -n busctl call org.freedesktop.login1 \
  /org/freedesktop/login1 org.freedesktop.login1.Manager Reboot b true >>"$LOG" 2>&1; then
  exit 0
fi
log "reboot Login1 impossible (loginctl/busctl/sudo-busctl)"
