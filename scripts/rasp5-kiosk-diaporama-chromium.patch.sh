#!/bin/bash
# Diaporamas /local ou mur-diaporama → Chromium (pas Firefox + veille).
set -euo pipefail
TARGET="${HOME}/bin/kiosk-firefox-goto-url.sh"
grep -q 'KIOSK_DIAPO_USE_CHROMIUM' "$TARGET" && { echo 'déjà patché diaporama'; exit 0; }
python3 - <<'PY'
from pathlib import Path
path = Path.home() / "bin/kiosk-firefox-goto-url.sh"
text = path.read_text(encoding="utf-8")
needle = "# Retour HA : fermer Chromium"
insert = '''is_mural_diaporama=0
case "$url" in
  *mural-nas-diaporama*|*mur-diaporama.html*)
    is_mural_diaporama=1
    ;;
esac
if [ "$is_mural_diaporama" -eq 1 ] && [ "${KIOSK_DIAPO_USE_CHROMIUM:-1}" = "1" ]; then
  if "${HOME}/bin/kiosk-external-chromium.sh" "$url"; then
    echo "goto-url: diaporama-chromium OK $(date)" >>"$LOG"
    exit 0
  fi
  echo "goto-url: diaporama-chromium échec $(date)" >>"$LOG"
fi

'''
if needle not in text:
    raise SystemExit("ancre introuvable")
path.write_text(text.replace(needle, insert + needle, 1), encoding="utf-8", newline="\n")
print("patched", path)
PY