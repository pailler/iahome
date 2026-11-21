# Mur tablette + Bose (3 lignes)

1. **Son sur la Bose** : active **Bluetooth Pi → Bose**, attends ~10 s, lance **YouTube**, mets le curseur **« Volume Bose (Bluetooth) »** à **100 %** (le Pi pousse alors ~150 % côté PipeWire). Vérifie aussi le **volume physique** de l’enceinte (boutons Bose) — le slider HA ne remplace pas l’enceinte.
2. **Son sur la tablette** : **Bluetooth OFF**, lance YouTube, slider **« Volume tablette »**.
3. En cas de doute : `script.mural_audio_reset_tablette` (tablette) ou `script.mural_activer_bluetooth_bose_pi` (Bose), puis relance la vidéo.