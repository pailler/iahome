# Pi 5 mur — checklist Régis (hors réseau)

**Situation (26/11/2026)** : changement câble **micro-USB → HDMI**, plantage. Messages boot observés :

- **`failed to find rp1 firmware driver`**
- **`unable to read partition as fat`** (nouveau)

**Le Pi n’est pas joignable sur le LAN** (`192.168.1.56` : ping/SSH timeout) → **pas de réparation à distance**.

**Interprétation probable** : la partition boot **FAT32** (`/boot/firmware`, souvent **partition 1** de la microSD) est **illisible ou corrompue**, ou la **carte SD est défectueuse**. Sans boot FAT, le firmware/kernel/RP1 ne se chargent pas correctement → symptôme RP1 à l’écran, **pas de pile réseau**, pas de SSH. **Priorité terrain : réparer ou réécrire la partition boot** (§ 4) avant de chercher un problème « driver » pur.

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
| **Reboot en boucle** (rainbow, logo, puis re-off) | Alim d’abord ; retirer **tout USB** (tactile, hub, clé) ; **partition FAT boot** ou SD défectueuse → § 4. |
| **`unable to read partition as fat`** | **Partition boot corrompue** ou carte SD en fin de vie → **§ 4 obligatoire** (lecteur PC). |
| **Écran figé** sur le message RP1 ou noir **sans** reboot | Peut suivre un boot FAT abimé ; sinon attendre **2–3 min** ; si login jamais vu → § 4 puis § 5. |
| **Login / bureau visible** mais mur noir | Souvent **kiosque Wayland**, pas le driver RP1 — voir § 6 quand le réseau revient. |

---

## 4. « unable to read partition as FAT » — réparer `/boot/firmware`

Le chargeur de démarrage du Pi lit une partition **vfat** (Raspberry Pi OS / Bookworm : montée en **`/boot/firmware`**). Si le FAT est invalide, le boot s’arrête ou affiche des erreurs en chaîne (RP1, pas d’OS, pas de réseau).

### Étapes (sans SSH)

1. **Arrêt** : couper alim USB-C, attendre 5 s.
2. **Retirer la microSD**, la mettre dans un **lecteur PC**.
3. **Identifier les partitions** (Linux / WSL) :
   ```bash
   lsblk -f
   # typique Pi : sdX1  vfat   BOOT / bootfs
   #              sdX2  ext4   rootfs
   ```
   Sur Windows, souvent une seule lecteur **`boot`** (FAT) visible ; la **ext4 root** n’est pas lue nativement.

4. **Réparer la partition FAT (partition 1)** :
   - **Linux / WSL** (remplacer `sdX1` ; **ne pas se tromper de disque**) :
     ```bash
     sudo umount /dev/sdX1 2>/dev/null
     sudo fsck.vfat -a /dev/sdX1
     # si questions : fsck.vfat -y /dev/sdX1
     ```
   - **Windows** : si la lettre de lecteur boot s’ouvre, **`chkdsk E: /F`** (lettre du volume boot) ; ou **Raspberry Pi Imager** → menu **Choose OS** → **Misc utility images** → **Raspberry Pi OS (other)** → **SD Card Copier / repair** selon version ; ou réparation via un outil vfat fiable — **ne pas formater** sans sauvegarde si la root ext4 doit être conservée.

5. **Contrôle après fsck** : la partition boot doit contenir au minimum `config.txt`, `cmdline.txt`, `kernel_*.img` ou `bcm2712-rpi-5-b.dtb`, répertoire `overlays/`, et sur Pi 5 souvent des fichiers sous `bcm2712*` / firmware RP1 livré sur l’image.

6. **Si `fsck.vfat` échoue** ou partition vide / tronquée :
   - **Sauver la root** (partition 2 **ext4**) si montable en lecture (Linux / WSL) : copier au minimum
     - `/home/rasp5/.config/ha-kiosk.env`
     - `/home/rasp5/bin/` et scripts kiosque
     - `~/.config/wayfire.ini` (ou chemin wayfire user)
     - exports systemd user `~/.config/systemd/user/` (timers kiosque)
   - **Réécrire uniquement le boot firmware** depuis une **image identique** (même OS, même variante 32/64) : extraire la partition 1 de l’image ou copier le contenu d’une SD fraîche flashée **sans effacer** la partition ext4 (opération manuelle avancée ; risque d’erreur).
   - **Autre Pi fonctionnel** : montage chroot / `rsync` du contenu `/boot/firmware` d’une carte saine **de même version OS** vers la carte à réparer (vérifier `cmdline.txt` : `root=PARTUUID=...` doit correspondre à la partition root de *cette* carte).
   - **`rpi-update` sur autre Pi** : seulement si vous savez synchroniser boot + root ; en général préférer **ré-imager** ou **ré-flasher uniquement boot** cohérent avec la root existante.

7. **Dernier recours** : **nouvelle flash** OS complète sur la microSD (Pi Imager), puis **restaurer** depuis backup ou repo git :
   - `~/bin/*` (scripts kiosque iahome)
   - `~/.config/ha-kiosk.env` (`KIOSK_WLR_OUTPUT=HDMI-A-1`, etc.)
   - wayfire + unités systemd user (`ha-kiosk-boot`, timers display-wake)

8. Remettre la SD dans le Pi, **alim USB-C 5 A** + HDMI, allumer. **Reboot terrain** après réparation FAT ; pas de correctif agent tant que le Pi n’a pas d’IP.

---

## 5. Boot minimal (sans SSH)

1. **Couper** le Pi (retirer USB-C 5 s).
2. Débrancher : hub USB, écran tactile USB, périphériques non essentiels ; **garder** HDMI + alimentation USB-C.
3. Rebrancher **alim seule** → voyant OK.
4. Brancher **HDMI**, rallumer.
5. Si ça boucle encore ou message **FAT** : § 4 (SD sur PC).

---

## 6. Dès que le Pi est de nouveau sur le réseau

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

## 7. Root ext4 / chroot (après FAT OK ou Pi qui boot mais cassé)

**Symptômes** : boot FAT réparé mais système instable, ou corruption après coupure pendant écriture sur la **root**.

1. **Éteindre** le Pi, **retirer la microSD**, lecteur PC.
2. **fsck root** (Linux / WSL) — **ne pas monter ext4 en écriture depuis Windows natif** :
   ```bash
   sudo fsck -f /dev/sdX2    # root ext4 — remplacer sdX2 par le bon périphérique
   ```
3. **Option avancée — chroot** (services cassés, réinstall paquets firmware) :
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
4. Si FAT + root irrécupérables : sauvegardes § 4.6 puis **ré-imager** (EEPROM du board en général intacte).

---

## Rappel agent

- **Cause probable** (26/11, hors LAN) : **partition boot FAT illisible** → explique **RP1 firmware** affiché **et** absence réseau ; confirmer après `fsck.vfat` ou remplacement boot.
- **Commandes distantes** : **aucune** tant que `192.168.1.56` ne répond pas.
- **Reboot Régis** : après **réparation FAT** ou réinsertion SD ; reboot **apt/eeprom** seulement après SSH OK.