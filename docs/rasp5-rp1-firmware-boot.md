# Pi 5 — « failed to find RP1 firmware driver »

## Ce que c’est

Sur **Raspberry Pi 5**, le message **`rp1-pio: failed to find RP1 firmware driver`** apparaît souvent **pendant quelques secondes au boot** : le noyau tente de charger le chip **RP1** (HDMI, USB, PIO) **avant** que le binaire firmware RP1 soit prêt (*deferred probe*). Ensuite `dmesg` affiche en général :

`rp1-firmware rp1_firmware: RP1 Firmware version …`

→ **Souvent un avertissement temporaire, pas un kernel panic**, si le système continue et que l’écran HDMI s’allume.

## Quand c’est bloquant

- **Boucle de reboot** ou écran figé **plusieurs minutes** sans login.
- **`xHCI host controller not responding, assume dead`** juste après (écran tactile USB + HDMI instable sur Pi 5).
- **Sous-alimentation** : mauvais câble **USB-C alimentation** (le changement micro-USB → HDMI ne remplace **pas** l’alim Pi).
- **Carte SD / partition boot** corrompue (le symptôme « suit » parfois la carte, pas l’EEPROM physique). Message **`unable to read partition as fat`** → partition **`/boot/firmware`** (vfat) à réparer **avant** tout diagnostic RP1 : voir [rasp5-regis-offline-recovery.md](./rasp5-regis-offline-recovery.md) § 4.

## Vérifications (SSH)

```bash
~/bin/rasp5-rp1-firmware-diagnose.sh
vcgencmd get_throttled   # doit être 0x0
dmesg | grep -i rp1
journalctl -b | grep -iE 'rp1|xhci|throttl'
```

## Correctifs recommandés (dans l’ordre)

1. **Alim** : USB-C **5 V 5 A** officiel (ou équivalent), câble **data+power** correct — HDMI écran **ne nourrit pas** le Pi.
2. **Écran** : câble HDMI sur **HDMI-A-1** (port 0), entrée HDMI correcte sur le moniteur ; `KIOSK_WLR_OUTPUT=HDMI-A-1`. Panneau tactile ILITEK (EDID minimal) : préférer **`KIOSK_WLR_MODE=1280x800`** (mode custom `wlr-randr`) plutôt que **1024×768** (ratio 4:3 qui écrase le rendu HA). Installer : `~/bin/rasp5-kiosk-hdmi-output-install.sh`.
3. **Mise à jour** (une fois boot OK) :
   ```bash
   sudo apt update && sudo apt full-upgrade -y
   sudo rpi-eeprom-update -a
   sudo reboot
   ```
4. Si **USB tactile** provoque mort xHCI : débrancher USB, boot, brancher après login ; ou mettre à jour EEPROM/bootloader (notes RP1 PCIe/xHCI dans les release notes 2712).
5. Si boot **très lent** ou mmc erreurs : sauvegarder, **ré-imager** la SD (problème parfois lié au contenu de la carte, pas l’EEPROM du board).

## Kiosque mur

Un échec **`ha-kiosk-boot`** (affichage Wayland pas prêt 120 s) peut donner l’impression de plantage **sans** lien RP1 — voir `~/kiosk.log` et `systemctl --user status ha-kiosk-boot`.

Désactiver temporairement le timer early si race au boot :

```bash
systemctl --user disable --now kiosk-display-wake-early.timer
```

## Pi hors LAN (checklist terrain)

Si **ping/SSH** sur `192.168.1.56` échouent : pas de correctif distant. Procédure courte Régis (alim USB-C, HDMI, boot minimal, SD/fsck/chroot) : **[rasp5-regis-offline-recovery.md](./rasp5-regis-offline-recovery.md)**.