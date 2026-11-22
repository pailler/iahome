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
if ! grep -q '^KIOSK_AUTO_RETURN_ECRANMURAL=' "$CONF"; then
  echo '# 0 = pas de retour auto ecranmural (idle 1h / recover). 1 pour réactiver.' >>"$CONF"
  echo 'KIOSK_AUTO_RETURN_ECRANMURAL=0' >>"$CONF"
fi
chmod +x "$BIN/kiosk-mural-auto-return.sh" "$BIN/kiosk-chromium-cdp-current-ha-path.py" 2>/dev/null || true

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
. "$CONF"
if [ "${KIOSK_AUTO_RETURN_ECRANMURAL:-0}" = "1" ]; then
  systemctl --user enable --now kiosk-ecranmural-idle.timer
else
  systemctl --user disable --now kiosk-ecranmural-idle.timer 2>/dev/null || true
  echo "idle timer désactivé (KIOSK_AUTO_RETURN_ECRANMURAL=0)"
fi
"${BIN}/kiosk-ecranmural-idle-touch.sh"
echo "OK DELAY=$(grep KIOSK_ECRANMURAL_IDLE_SEC "$CONF") AUTO_RETURN=$(grep KIOSK_AUTO_RETURN_ECRANMURAL "$CONF" || echo none)"
systemctl --user is-enabled kiosk-ecranmural-idle.timer 2>&1 || true