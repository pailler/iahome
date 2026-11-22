#!/bin/bash
# Désactive veille mur : timer keep-awake, nuit HA off, KIOSK_VEILLE_DISABLED, wayfire dpms -1.
set -euo pipefail
BIN="${HOME}/bin"
CONF="${HOME}/.config/ha-kiosk.env"
WF="${HOME}/.config/wayfire.ini"
mkdir -p "${HOME}/.config/systemd/user"

touch "$CONF"
grep -q '^KIOSK_VEILLE_DISABLED=' "$CONF" \
  && sed -i 's/^KIOSK_VEILLE_DISABLED=.*/KIOSK_VEILLE_DISABLED=1/' "$CONF" \
  || echo 'KIOSK_VEILLE_DISABLED=1' >>"$CONF"
grep -q '^KIOSK_MURAL_KEEP_AWAKE=' "$CONF" \
  && sed -i 's/^KIOSK_MURAL_KEEP_AWAKE=.*/KIOSK_MURAL_KEEP_AWAKE=1/' "$CONF" \
  || echo 'KIOSK_MURAL_KEEP_AWAKE=1' >>"$CONF"
# Garde-fou RAM (reboot 80 %) : inchangé ici — voir rasp5-kiosk-ram-reboot-install.sh

if [ -f "$WF" ] && ! grep -q '^dpms_timeout=-1' "$WF"; then
  if grep -q '^\[idle\]' "$WF"; then
    sed -i '/^\[idle\]/,/^\[/ s/^dpms_timeout=.*/dpms_timeout=-1/' "$WF"
  else
    printf '\n[idle]\ndpms_timeout=-1\n' >>"$WF"
  fi
fi

systemctl --user disable --now kiosk-veille-watch.timer nuit-debut.timer nuit-fin.timer 2>/dev/null || true
rm -f "${HOME}/.kiosk-veille-active" "${HOME}/.kiosk-veille-night"

cat >"${HOME}/.config/systemd/user/kiosk-mural-keep-awake.service" <<'UNIT'
[Unit]
Description=Mur kiosque — empêcher blanking HDMI/DPMS
After=graphical-session.target

[Service]
Type=oneshot
Environment=DISPLAY=:0
Environment=WAYLAND_DISPLAY=wayland-1
ExecStart=%h/bin/kiosk-mural-keep-display-awake.sh
UNIT

cat >"${HOME}/.config/systemd/user/kiosk-mural-keep-awake.timer" <<'UNIT'
[Unit]
Description=Keep-awake mur (toutes les 90 s)

[Timer]
OnBootSec=45
OnUnitActiveSec=90
AccuracySec=15
Persistent=true

[Install]
WantedBy=timers.target
UNIT

cat >"${HOME}/.config/systemd/user/kiosk-chromium-mural-recover.service" <<'UNIT'
[Unit]
Description=Rétablit Chromium mur (onglet vide / process mort)

[Service]
Type=oneshot
Environment=DISPLAY=:0
Environment=WAYLAND_DISPLAY=wayland-1
ExecStart=%h/bin/kiosk-chromium-mural-recover.sh
UNIT

cat >"${HOME}/.config/systemd/user/kiosk-chromium-mural-recover.timer" <<'UNIT'
[Unit]
Description=Vérifie Chromium mur toutes les 2 min

[Timer]
OnBootSec=3min
OnUnitActiveSec=2min
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now kiosk-mural-keep-awake.timer
systemctl --user enable --now kiosk-chromium-mural-recover.timer
"${BIN}/rasp5-kiosk-disable-legacy-firefox-check.sh" 2>/dev/null || true

chmod +x "$BIN"/kiosk-mural-keep-display-awake.sh "$BIN"/kiosk-display-wake.sh "$BIN"/ha-veille-watch.sh \
  "$BIN"/kiosk-chromium-mural-recover.sh "$BIN"/kiosk-return-ha.sh "$BIN"/kiosk-ecranmural-idle-watch.sh \
  "$BIN"/kiosk-mural-auto-return.sh "$BIN"/kiosk-chromium-cdp-current-ha-path.py "$BIN"/kiosk-session-env.sh

echo "OK veille_disabled=$(grep KIOSK_VEILLE_DISABLED "$CONF")"
systemctl --user is-active kiosk-mural-keep-awake.timer kiosk-chromium-mural-recover.timer
systemctl --user is-enabled nuit-debut.timer nuit-fin.timer kiosk-veille-watch.timer 2>&1 || true