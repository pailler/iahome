#!/bin/bash
# Diagnostic Pi 5 — message « failed to find RP1 firmware driver » au boot.
# Exécuter sur rasp5 en SSH : ~/bin/rasp5-rp1-firmware-diagnose.sh | tee ~/rp1-diag-$(date +%F-%H%M).txt
set -uo pipefail

echo "=== $(date) rp1-firmware-diagnose ==="
echo "--- uname / vcgencmd ---"
uname -a
vcgencmd version 2>/dev/null || true
vcgencmd get_throttled 2>/dev/null || true
echo "throttled: bit0=under-voltage bit1=arm-freq-capped bit2=throttled"

echo "--- rp1 dmesg (boot actuel) ---"
dmesg 2>/dev/null | grep -iE 'rp1|firmware|deferred probe|xhci.*dead|mmc' || true

echo "--- journal firmware (ce boot) ---"
journalctl -b -k --no-pager 2>/dev/null | grep -iE 'rp1|throttl|under-voltage|xhci' | tail -40 || true

echo "--- ha-kiosk / display wake ---"
systemctl --user is-active ha-kiosk-boot.service 2>&1 || true
systemctl --user is-failed ha-kiosk-boot.service 2>&1 || true
journalctl --user -u kiosk-display-wake-early.service -b --no-pager 2>&1 | tail -15 || true
journalctl --user -u ha-kiosk-boot.service -b --no-pager 2>&1 | tail -20 || true

echo "--- wlr-randr / env ---"
grep KIOSK_WLR ~/.config/ha-kiosk.env 2>/dev/null || true
DISPLAY=:0 WAYLAND_DISPLAY=wayland-1 XDG_RUNTIME_DIR=/run/user/$(id -u) wlr-randr 2>/dev/null | head -18 || true

echo "--- firmware rp1 on disk ---"
ls -la /lib/firmware/rp1/ 2>/dev/null | head -15 || echo "no /lib/firmware/rp1"

echo "--- apt versions ---"
dpkg -l 2>/dev/null | grep -iE 'firmware|raspi|raspberrypi' | head -25 || true
apt-cache policy raspberrypi-bootloader raspberrypi-kernel rpi-eeprom 2>/dev/null | sed -n '1,30p' || true
command -v rpi-eeprom-update >/dev/null && rpi-eeprom-update 2>/dev/null || true

echo "--- si firmware manquant (à lancer manuellement, puis reboot si paquets/eeprom changés) ---"
echo "# sudo apt update"
echo "# sudo apt install --reinstall raspberrypi-sys-mods linux-firmware-raspi"
echo "# sudo rpi-eeprom-update -a"

echo "--- fin (voir si rp1-firmware charge après deferred) ---"
dmesg 2>/dev/null | grep 'RP1 Firmware version' || echo "PAS DE rp1-firmware chargé — anormal si boot fini"