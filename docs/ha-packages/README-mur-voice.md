# Mur vocal (Assist / scripts)

Déploiement : `node scripts/ha-deploy-kiosk-mur-voice.mjs` (copie package + phrases, puis `reload_all`).

Après la **première** installation des phrases `custom_sentences/fr/mur_ecran.yaml`, un **redémarrage complet** de Home Assistant peut être nécessaire pour qu’Assist les charge (l’API `/conversation/process` renvoie sinon une erreur 500).

Test API : `node scripts/ha-test-mural-voice.mjs` (défaut : `music_assistant`).

## Phrase type (Assist)

**« Sur le mur, affiche [écran] »**

Variantes reconnues : « Affiche [écran] sur le mur », « Mets [écran] sur l’écran mural ».

Pour une URL : **« Affiche le site https://example.com sur le mur »**.

## Noms d’écran (slots)

| Dites… | Écran |
|--------|--------|
| tableau mural, l’accueil (mur) | Tableau mural (`ecranmural`) |
| plan 3 D, plan trois D | Plan 3D |
| music assistant, musique | Music Assistant |
| intégrations | Intégrations HA |
| automatisations | Automatisations HA |
| youtube, la vidéo | YouTube (lien dans `input_text.mural_youtube_url`) |
| site web | Site (`input_text.mural_site_web_url` ou URL dans la phrase) |

Script technique : `script.mural_ecran_vocal` (champ `ecran` : codes `tableau_mural`, `plan_3d`, …).

Google Home : le domaine `script` est déjà exposé ; la formulation naturelle passe surtout par **Assist** (app HA, satellite voix). Sinon appeler le script depuis une routine avec le champ `ecran`.