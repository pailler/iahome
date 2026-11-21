#!/bin/bash
# Active le reboot kiosque quand la RAM utilisée dépasse le seuil (défaut 80 %).
# Reboot via loginctl (session utilisateur, sans sudo). Ne recycle pas Chromium seul.
set -euo pipefail
BIN="${HOME}/bin"
CONF="${HOME}/.config/ha-kiosk.env"
UNIT_DIR="${HOME}/.config/systemd/user"

mkdir -p "$UNIT_DIR"
touch "$CONF"

set_kv() {
  local key="$1" val="$2"
  if grep -q "^${key}=" "$CONF"; then
    sed -i "s/^${key}=.*/${key}=${val}/" "$CONF"
  else
    echo "${key}=${val}" >>"$CONF"
  fi
}

set_kv KIOSK_RAM_REBOOT_DISABLED 0
set_kv KIOSK_RAM_REBOOT_PCT "${KIOSK_RAM_REBOOT_PCT:-80}"
set_kv KIOSK_RAM_REBOOT_GRACE_SEC "${KIOSK_RAM_REBOOT_GRACE_SEC:-300}"
set_kv KIOSK_RAM_REBOOT_COOLDOWN_SEC "${KIOSK_RAM_REBOOT_COOLDOWN_SEC:-600}"

chmod +x "$BIN/kiosk-ram-reboot-watch.sh" 2>/dev/null || true

cat >"${UNIT_DIR}/kiosk-ram-reboot-watch.service" <<'UNIT'
[Unit]
Description=Kiosque — reboot si RAM au-dessus du seuil

[Service]
Type=oneshot
ExecStart=%h/bin/kiosk-ram-reboot-watch.sh
UNIT

cat >"${UNIT_DIR}/kiosk-ram-reboot-watch.timer" <<'UNIT'
[Unit]
Description=Vérifie la RAM kiosque (reboot > seuil)

[Timer]
OnBootSec=3min
OnUnitActiveSec=60
AccuracySec=30
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now kiosk-ram-reboot-watch.timer

echo "OK $(grep -E '^KIOSK_RAM_REBOOT' "$CONF" || true)"
systemctl --user is-enabled kiosk-ram-reboot-watch.timer
systemctl --user is-active kiosk-ram-reboot-watch.timer
mem_avail=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)
mem_total=$(awk '/MemTotal:/ {print $2}' /proc/meminfo)
used_pct=$(( (mem_total - mem_avail) * 100 / mem_total ))
echo "RAM_used_pct=${used_pct} threshold=${KIOSK_RAM_REBOOT_PCT:-80}"
