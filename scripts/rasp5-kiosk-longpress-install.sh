#!/bin/bash
# Service appui long → ecranmural (ne modifie pas KIOSK_ECRANMURAL_IDLE_SEC).
set -euo pipefail
BIN="${HOME}/bin"
CONF="${HOME}/.config/ha-kiosk.env"

chmod +x "$BIN/kiosk-longpress-go-ecranmural.sh" "$BIN/kiosk-longpress-ecranmural.py"
sed -i 's/\r$//' "$BIN/kiosk-longpress-go-ecranmural.sh" "$BIN/kiosk-longpress-ecranmural.py" 2>/dev/null || true

touch "$CONF"
grep -q '^KIOSK_LONGPRESS_MS=' "$CONF" \
  && sed -i 's/^KIOSK_LONGPRESS_MS=.*/KIOSK_LONGPRESS_MS=900/' "$CONF" \
  || echo 'KIOSK_LONGPRESS_MS=900' >>"$CONF"

command -v python3 >/dev/null
python3 -c "import evdev" 2>/dev/null || sudo apt-get install -y python3-evdev

mkdir -p "${HOME}/.config/systemd/user"
cat >"${HOME}/.config/systemd/user/kiosk-longpress-ecranmural.service" <<'UNIT'
[Unit]
Description=Appui long écran → ecranmural (kiosque mur)
After=graphical-session.target

[Service]
Type=simple
Restart=on-failure
RestartSec=3
Environment=DISPLAY=:0
Environment=WAYLAND_DISPLAY=wayland-1
Environment=XDG_RUNTIME_DIR=/run/user/1000
ExecStart=%h/bin/kiosk-longpress-ecranmural.py

[Install]
WantedBy=default.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now kiosk-longpress-ecranmural.service
sleep 1
systemctl --user is-active kiosk-longpress-ecranmural.service
grep KIOSK_ECRANMURAL_IDLE_SEC "$CONF" || true
grep KIOSK_LONGPRESS_MS "$CONF"