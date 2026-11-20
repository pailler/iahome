# Mur kiosque — pas de veille écran

## Cause fréquente écran noir (YouTube)

1. **`ha-veille-watch`** avec `KIOSK_VEILLE_DISABLED=1` appelait encore **`reveil-kiosk`** si l’URL n’était pas `ecranmural` → coupure de la vidéo / écran noir.
2. **`kiosk-display-wake.sh`** avec **`wlr-randr --mode 1920x1080`** à répétition → flash noir HDMI pendant lecture.
3. **`veille-ram.sh`** / veille téléphone / nuit 1h–7h (timers `nuit-debut` / `nuit-fin`).
4. Wayfire : garder **`[idle] dpms_timeout=-1`** dans `~/.config/wayfire.ini`.

## Correctifs

| Fichier | Rôle |
|---------|------|
| `scripts/ha-veille-watch.sh` | Veille désactivée → keep-awake soft seulement |
| `scripts/kiosk-mural-keep-display-awake.sh` | xset + HDMI `--on`, sans reset mode |
| `scripts/kiosk-display-wake.sh` | `KIOSK_DISPLAY_WAKE_SOFT=1` évite `--mode` |
| `scripts/rasp5-kiosk-mural-no-sleep-install.sh` | Timers + `ha-kiosk.env` |

Install sur rasp5 :

```bash
~/bin/rasp5-kiosk-mural-no-sleep-install.sh
```

Ne pas utiliser `wlr-randr --off` sur le mur.