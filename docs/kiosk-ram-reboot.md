# Garde RAM kiosque (reboot à 80 %)

## Comportement

- **`kiosk-ram-reboot-watch.sh`** : toutes les ~60 s (timer user), si **RAM utilisée ≥ seuil** → **`loginctl reboot`** (pas de `sudo`, pas de kill Chromium isolé).
- Seuil par défaut : **`KIOSK_RAM_REBOOT_PCT=80`** (via `~/.config/ha-kiosk.env`).
- Grâce après boot : **`KIOSK_RAM_REBOOT_GRACE_SEC=300`** ; anti-rebond : **`KIOSK_RAM_REBOOT_COOLDOWN_SEC=600`**.
- Désactiver : `KIOSK_RAM_REBOOT_DISABLED=1`.
- Test sans reboot : `KIOSK_RAM_REBOOT_DRY_RUN=1` (log seulement).

Distinct de **`kiosk-ram-guard.sh`** (recyclage navigateur / veille vers 92–94 %) : ne pas confondre avec le reboot 80 %.

## Installation sur rasp5

```bash
~/bin/rasp5-kiosk-ram-reboot-install.sh
systemctl --user status kiosk-ram-reboot-watch.timer
```

Logs : `~/ram-reboot-watch.log`.
