# Pi 5 mur — checklist Régis (hors réseau)

**Situation (26/11/2026)** : message boot **`failed to find rp1 firmware driver`**, changement câble **micro-USB → HDMI**, plantage. **Le Pi n’est pas joignable sur le LAN** (`192.168.1.56` : ping/SSH timeout) → **pas de réparation à distance**.

Référence technique : [rasp5-rp1-firmware-boot.md](./rasp5-rp1-firmware-boot.md).

---

## 1. Avant tout : alimentation (souvent la vraie cause)

| À faire | Pourquoi |
|--------|----------|
| Brancher le Pi en **USB-C 5 V / 5 A** (officiel ou qualité équivalente) **en plus** du HDMI | Le **câble HDMI ne nourrit pas** le Pi. Un ancien câble micro-USB pouvait alimenter un écran ; le Pi 5 reste sur **USB-C** uniquement. |
| Vérifier voyant **d’alimentation** (rouge/vert selon board) | Clignotement bizarre ou éteint → mauvais bloc, mauvais câble, ou surcharge. |
| Éviter hub USB alimenté qui « pique » la 5 V du Pi au boot | Sous-tension → message RP1, USB mort (`xHCI`), reboot. |

---

## 2. Câble vidéo

- HDMI sur le port **HDMI0 / HDMI-A-1** (pas le mini si confondu avec l’écran DSI d’avant).
- Bonne **entrée HDMI** sur le moniteur.
- Noter si le message RP1 **s’affiche puis disparaît** ou si l’écran **reste noir** longtemps.

---

## 3. Symptôme : boucle reboot vs écran figé

| Comportement | Piste |
|----------------|------|
| **Reboot en boucle** (rainbow, logo, puis re-off) | Alim d’abord ; retirer **tout USB** (tactile, hub, clé) ; carte SD mal montée ou image boot abimée. |
| **Écran figé** sur le message RP1 ou noir **sans** reboot | Attendre **2–3 min** (premier boot long) ; si rien : alim + HDMI ; si login jamais vu → boot logiciel ou kiosque. |
| **Login / bureau visible** mais mur noir | Souvent **kiosque Wayland**, pas le driver RP1 — voir § 5 quand le réseau revient. |

---

## 4. Boot minimal (sans SSH)

1. **Couper** le Pi (retirer USB-C 5 s).
2. Débrancher : hub USB, écran tactile USB, périphériques non essentiels ; **garder** HDMI + alimentation USB-C.
3. Rebrancher **alim seule** → voyant OK.
4. Brancher **HDMI**, rallumer.
5. Si ça boucle encore : § 6 (SD sur PC).

---

## 5. Dès que le Pi est de nouveau sur le réseau

Depuis un PC du même LAN :

```text
ping 192.168.1.56
ssh rasp5@192.168.1.56
```

Puis sur le Pi :

```bash
~/bin/rasp5-rp1-firmware-diagnose.sh | tee ~/rp1-diag-$(date +%F-%H%M).txt
vcgencmd get_throttled   # objectif : 0x0

sudo apt update
sudo apt install --reinstall raspberrypi-sys-mods linux-firmware-raspi 2>/dev/null || \
  sudo apt install --reinstall raspberrypi-sys-mods firmware-linux-free 2>/dev/null
command -v rpi-eeprom-update >/dev/null && sudo rpi-eeprom-update -a

systemctl --user status ha-kiosk-boot
grep KIOSK_WLR ~/.config/ha-kiosk.env
```

- Si **`RP1 Firmware version`** apparaît dans le diagnostic et **throttled 0x0** : le message boot était souvent un **deferred probe** — **reboot** après `apt`/`eeprom` si paquets ou EEPROM mis à jour, sinon **pas obligatoire**.
- Si **écran noir** mais SSH OK : `systemctl --user restart ha-kiosk-boot` ; voir `~/kiosk.log`.
- **Grim / preuve mur** : seulement **après** réseau + kiosque stables (pas tant que le Pi est hors ligne).

Script diagnostic (repo) : `scripts/rasp5-rp1-firmware-diagnose.sh` → copier dans `~/bin/` si absent.

---

## 6. Mort total ou SD suspecte (lecteur PC)

**Symptômes** : pas de voyant stable, pas d’affichage, ou corruption après coupure pendant écriture.

1. **Éteindre** le Pi, **retirer la microSD**.
2. **Lecteur PC** :
   - Windows : les partitions **boot** (FAT, souvent `bootfs`) et **root** (ext4) peuvent s’afficher ; sur ext4, utiliser **WSL**, **Linux live**, ou outils type Paragon/ext2fsd **en lecture** puis réparation prudente.
   - Vérifier visuellement que la partition **boot** contient `config.txt`, `cmdline.txt`, dossier `overlays/`.
3. **fsck** (Linux / WSL), **sans monter en écriture Windows sur ext4** :
   ```bash
   sudo fsck -f /dev/sdX2    # root ext4 — remplacer sdX2 par le bon périphérique
   ```
   Pour la partition FAT boot : `fsck.vfat /dev/sdX1` si nécessaire.
4. **Option avancée — chroot** (si le Pi boot mais services cassés, ou pour réinstaller paquets) :
   ```bash
   # Sur une machine Linux, SD branchée
   sudo mkdir -p /mnt/rasp5
   sudo mount /dev/sdX2 /mnt/rasp5
   sudo mount /dev/sdX1 /mnt/rasp5/boot/firmware  # chemin selon image (parfois /boot)
   sudo mount --bind /dev /mnt/rasp5/dev
   sudo mount --bind /proc /mnt/rasp5/proc
   sudo mount --bind /sys /mnt/rasp5/sys
   sudo chroot /mnt/rasp5
   apt update && apt install --reinstall raspberrypi-sys-mods linux-firmware-raspi
   exit
   # démonter proprement dans l’ordre inverse
   ```
5. Si fsck / boot impossible : **sauvegarder** `ha-kiosk.env`, timers user, `~/bin/` depuis la partition si lisible ; **ré-imager** la SD (l’EEPROM du board reste en général intacte).

---

## Rappel agent

- **Cause exacte** du plantage actuel : **inconnue** tant qu’il n’y a pas `dmesg`/diag SSH.
- **Reboot Régis** : utile après mise à jour firmware/EEPROM ; pour un test **matériel** (alim + HDMI seuls), un reboot **après** changement de câblage suffit.