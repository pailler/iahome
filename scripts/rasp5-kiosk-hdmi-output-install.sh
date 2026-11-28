#!/bin/bash
# Mur tablette HDMI-A-1 : env + mode wlr-randr (labwc/wayfire). Ne pas forcer HDMI-A-1 si débranché.
set -euo pipefail
BIN="${HOME}/bin"
CONF="${HOME}/.config/ha-kiosk.env"
WF="${HOME}/.config/wayfire.ini"
chmod +x "$BIN/kiosk-wlr-output.sh" "$BIN/kiosk-display-wake.sh"
sed -i 's/\r$//' "$BIN/kiosk-wlr-output.sh" "$BIN/kiosk-display-wake.sh" 2>/dev/null || true
touch "$CONF"
grep -q '^KIOSK_WLR_OUTPUT=' "$CONF" || echo 'KIOSK_WLR_OUTPUT=HDMI-A-1' >>"$CONF"
grep -q '^KIOSK_WLR_MODE=' "$CONF" || echo 'KIOSK_WLR_MODE=1280x800' >>"$CONF"
grep -q '^KIOSK_WLR_MODE_HDMI=' "$CONF" || echo 'KIOSK_WLR_MODE_HDMI=1280x800' >>"$CONF"
if [ -f "$WF" ] && ! grep -q '^\[output:HDMI-A-1\]' "$WF"; then
  python3 - "$WF" <<'PY'
import sys
from pathlib import Path
wf = Path(sys.argv[1])
text = wf.read_text(encoding="utf-8")
block = """
[output:HDMI-A-1]
mode=1920x1080@60000
position=0,0
transform=normal
"""
if "[output:HDMI-A-1]" not in text:
    if "[output:HDMI-A-1]" in text:
        text = text.replace("[output:HDMI-A-1]", block.strip() + "\n\n[output:HDMI-A-1]", 1)
    else:
        text = text.rstrip() + "\n" + block
    wf.write_text(text, encoding="utf-8")
    print("wayfire: [output:HDMI-A-1] ajouté")
PY
fi
KIOSK_DISPLAY_WAKE_BOOT=1 KIOSK_DISPLAY_WAKE_SOFT=0 "$BIN/kiosk-display-wake.sh" || true
echo "OK $(grep KIOSK_WLR_OUTPUT "$CONF" || true)"
DISPLAY=:0 WAYLAND_DISPLAY=wayland-1 XDG_RUNTIME_DIR=/run/user/1000 wlr-randr 2>/dev/null | head -12 || true