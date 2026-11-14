#!/bin/bash
# Installe minuteur 1 h → ecranmural (hooks + systemd). Exécuter sur rasp5.
set -euo pipefail
BIN="${HOME}/bin"
HOOK_LINE='${HOME}/bin/kiosk-ecranmural-idle-touch.sh 2>/dev/null || true'
CONF="${HOME}/.config/ha-kiosk.env"

chmod +x "$BIN/kiosk-ecranmural-idle-touch.sh" "$BIN/kiosk-ecranmural-idle-watch.sh"
sed -i 's/\r$//' "$BIN/kiosk-ecranmural-idle-touch.sh" "$BIN/kiosk-ecranmural-idle-watch.sh" 2>/dev/null || true

touch "$CONF"
grep -q '^KIOSK_ECRANMURAL_IDLE_SEC=' "$CONF" \
  && sed -i 's/^KIOSK_ECRANMURAL_IDLE_SEC=.*/KIOSK_ECRANMURAL_IDLE_SEC=3600/' "$CONF" \
  || echo 'KIOSK_ECRANMURAL_IDLE_SEC=3600' >>"$CONF"

add_hook() {
  local script="$1"
  local path="$BIN/$script"
  [ -f "$path" ] || return 0
  grep -q 'kiosk-ecranmural-idle-touch' "$path" && return 0
  python3 - "$path" <<'PY'
import sys
from pathlib import Path
path = Path(sys.argv[1])
text = path.read_text(encoding="utf-8")
line = '"${HOME}/bin/kiosk-ecranmural-idle-touch.sh" 2>/dev/null || true'
needle = "set -uo pipefail"
if line not in text and needle in text:
    path.write_text(text.replace(needle, needle + "\n" + line, 1), encoding="utf-8", newline="\n")
    print("hook", path.name)
PY
}

for s in kiosk-ha-navigate.sh kiosk-return-ha.sh kiosk-external-chromium.sh kiosk-youtube-chromium.sh kiosk-firefox-goto-url.sh; do
  add_hook "$s"
done

mkdir -p "${HOME}/.config/systemd/user"
cat >"${HOME}/.config/systemd/user/kiosk-ecranmural-idle.service" <<'UNIT'
[Unit]
Description=Retour automatique ecranmural après 1 h (navigation)

[Service]
Type=oneshot
Environment=DISPLAY=:0
Environment=WAYLAND_DISPLAY=wayland-1
Environment=XDG_RUNTIME_DIR=/run/user/1000
ExecStart=%h/bin/kiosk-ecranmural-idle-watch.sh
UNIT

cat >"${HOME}/.config/systemd/user/kiosk-ecranmural-idle.timer" <<'UNIT'
[Unit]
Description=Vérifie retour ecranmural (3600 s) chaque minute

[Timer]
OnCalendar=*:*:00
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now kiosk-ecranmural-idle.timer
"${BIN}/kiosk-ecranmural-idle-touch.sh"
echo "OK DELAY=$(grep KIOSK_ECRANMURAL_IDLE_SEC "$CONF")"
systemctl --user is-active kiosk-ecranmural-idle.timer