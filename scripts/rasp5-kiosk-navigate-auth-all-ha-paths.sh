#!/bin/bash
# Sur rasp5 : routes HA (config, panneaux custom, lovelace) → kiosk-return-ha.sh (authSig + Chromium).
# Sans ça, Firefox ouvre l’URL nue → page blanche (pas de session).
set -euo pipefail
TARGET="${HOME}/bin/kiosk-ha-navigate.sh"
BACKUP="${TARGET}.bak.$(date +%Y%m%d%H%M%S)"
cp -a "$TARGET" "$BACKUP"
python3 - <<'PY'
from pathlib import Path
path = Path.home() / "bin/kiosk-ha-navigate.sh"
text = path.read_text(encoding="utf-8")
old = '''if [[ "$PATH_REL" == /lovelace/* ]]; then
  if "${HOME}/bin/kiosk-return-ha.sh" "$PATH_REL"; then
    echo "navigate: return-ha ${PATH_REL} $(date)" >>"$LOG"
    exit 0
  fi
  echo "navigate échec return-ha: ${PATH_REL} $(date)" >>"$LOG"
  exit 1
fi'''
new = '''should_return_ha() {
  case "$PATH_REL" in
    /lovelace/*|/config/*) return 0 ;;
    /local/*) return 1 ;;
    http://*|https://*) return 1 ;;
    /*) return 0 ;;
    *) return 1 ;;
  esac
}
if should_return_ha; then
  if "${HOME}/bin/kiosk-return-ha.sh" "$PATH_REL"; then
    echo "navigate: return-ha ${PATH_REL} $(date)" >>"$LOG"
    exit 0
  fi
  echo "navigate échec return-ha: ${PATH_REL} $(date)" >>"$LOG"
  exit 1
fi'''
if old not in text:
    raise SystemExit("kiosk-ha-navigate.sh: bloc attendu introuvable (déjà patché ?)")
path.write_text(text.replace(old, new), encoding="utf-8")
print("patched", path)
PY
grep -A20 'should_return_ha' "$TARGET" | head -22