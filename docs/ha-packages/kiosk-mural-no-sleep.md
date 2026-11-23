# Mur kiosque — pas de veille écran

## Cause fréquente écran noir (YouTube)

1. **`check-firefox.timer` (système, /5 min)** : sans Firefox, lançait **`kiosk-launch.sh` → `kiosk-return-ha.sh` → `pkill chromium`** pendant YouTube (HDMI reste ON).
2. **`ha-veille-watch`** avec `KIOSK_VEILLE_DISABLED=1` pouvait encore forcer **`reveil-kiosk`** hors `ecranmural`.
3. **`kiosk-display-wake.sh`** avec **`wlr-randr --mode 1920x1080`** à répétition → flash noir HDMI.
4. Crash Chromium **GPU FATAL** après `pkill` répétés ; écran noir = **0 process Chromium**, pas HDMI OFF.
5. Wayfire : **`[idle] dpms_timeout=-1`** ; timers nuit désactivés.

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
**Sortie image mur :** tablette tactile = **DSI-1** (KIOSK_WLR_OUTPUT=DSI-1 dans ha-kiosk.env). HDMI-A-1/A-2 = ports TV (souvent débranchés). Bose = BT.
