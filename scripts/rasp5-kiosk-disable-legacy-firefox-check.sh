#!/bin/bash
# Désactive check-firefox toutes les 5 min (tuait Chromium / YouTube). Installe le script corrigé.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${SCRIPT_DIR}/check-firefox.sh"
[ -f "$SRC" ] || SRC="${HOME}/bin/check-firefox.sh"
sudo cp "$SRC" /usr/local/bin/check-firefox.sh
sudo chmod 755 /usr/local/bin/check-firefox.sh
sudo systemctl disable --now check-firefox.timer 2>/dev/null || true
sudo systemctl mask check-firefox.timer 2>/dev/null || true
echo "OK check-firefox.timer masked; script $(head -1 /usr/local/bin/check-firefox.sh)"
systemctl is-enabled check-firefox.timer 2>&1 || true