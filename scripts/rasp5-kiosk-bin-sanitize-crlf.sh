#!/bin/bash
# Sur le Pi : retire CR des scripts kiosk (évite wayland-1\r et shebangs cassés).
set -euo pipefail
BIN="${HOME}/bin"
for f in "$BIN"/kiosk-*.sh "$BIN"/start-kiosk-boot.sh "$BIN"/ha-*.sh; do
  [ -f "$f" ] || continue
  sed -i 's/\r$//' "$f"
done
echo "OK CRLF sanitized in $BIN"