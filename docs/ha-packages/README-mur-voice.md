# Mur vocal — tous les boutons `/lovelace/pi`

Génération : `node scripts/ha-generate-mur-voice-package.mjs`  
Déploiement : `node scripts/ha-deploy-kiosk-mur-voice.mjs` (génère + copie + `reload_all` + `conversation/reload`)

**Phrase type :** `Sur le mur, affiche …` ou `Affiche … sur le mur`  
**URL :** `Affiche iahome.fr sur le mur` (wildcard, inchangé)

Tests : `node scripts/ha-test-mur-voice-all-phrases.mjs` (33 phrases → HTTP 200)

## Phrase recommandée par écran

| Dites à Assist | Écran |
|----------------|--------|
| sur le mur affiche **le tableau mural** | Accueil ecranmural |
| … **le dashboard principal** | Dashboard principal |
| … **la météo** | Carte météo |
| … **le plan 3 d** | Plan 3D |
| … **les lumières** | Lumières |
| … **la sécurité** | Sécurité & caméras |
| … **la surveillance nas** | NAS |
| … **la musique** | Vue musique |
| … **music assistant** | Music Assistant |
| … **les intégrations** | Intégrations |
| … **les automatisations** | Automatisations |
| … **youtube** | YouTube |
| … **le site web** | Site (helper URL) |
| **affiche iahome.fr sur le mur** | Site (domaine dans la phrase) |
| … **la carte des vents** | Earth nullschool vents |
| … **la carte pm2 point 5** | PM2.5 |
| … **le radar pluie** | Windy |
| … **la vigilance yvelines** | Vigilance 78 |
| … **la vigilance nationale** | Vigilance France |
| … **la carte des orages** | Blitzortung |
| … **vigicrues** | Vigicrues |
| … **le diaporama nas** | Photos NAS |
| … **le diaporama annaelle** | Mariage Annaëlle |
| … **le diaporama stéphanie** | Mariage Stéphanie |
| … **la rétrospective 2025** | Rétro 2025 |
| … **le best off** | Best off |
| … **le diaporama humain** | Série Humain |
| … **le diaporama urbain** | Urbain |
| … **le diaporama terrain** | Terrain |
| … **le diaporama artistique** | Artistique |
| … **le diaporama animal** | Animal |
| … **le diaporama paris** | Paris |
| … **la galerie privée** | Galerie privée |

Variantes : alias listés dans `scripts/mur-voice-pi-routes.mjs` (78 entrées `in:`).