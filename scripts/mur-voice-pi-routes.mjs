// Table de routage voix ↔ boutons vue Lovelace pi (source unique).
export const MUR_VOICE_ROUTES = [
  { code: 'tableau_mural', path: '/lovelace/ecranmural', ecran_id: 'ecranmural', phrases: ["le tableau mural", 'tableau mural', "l'accueil mur", "l'accueil", 'ecranmural'] },
  { code: 'dashboard_principal', path: '/lovelace/dashboard-principal', ecran_id: 'dashboard-principal', phrases: ['le dashboard principal', 'dashboard principal'] },
  { code: 'meteo', path: '/lovelace/meteo', ecran_id: 'meteo', phrases: ['la météo', 'la météo complète', 'carte météo'] },
  { code: 'plan_3d', path: '/lovelace/floorplan', ecran_id: 'floorplan', phrases: ['le plan 3 d', 'plan 3 d', 'plan trois d', 'le plan trois d'] },
  { code: 'lumieres', path: '/lovelace/lumieres', ecran_id: 'lumieres', phrases: ['les lumières', 'lumières', 'les lumieres'] },
  { code: 'securite', path: '/lovelace/securite', ecran_id: 'securite', phrases: ['la sécurité', 'securite', 'les caméras', 'sécurité et caméras'] },
  { code: 'nas', path: '/lovelace/nas', ecran_id: 'nas', phrases: ['la surveillance nas', 'surveillance nas', 'le nas'] },
  { code: 'musique', path: '/lovelace/musique', ecran_id: 'musique', phrases: ['la musique', 'vue musique'] },
  { code: 'music_assistant', path: '/d5369777_music_assistant', ecran_id: 'music-assistant', phrases: ['music assistant', 'musique assistant'] },
  { code: 'integrations', path: '/config/integrations', ecran_id: 'config-integrations', phrases: ['les intégrations', 'intégrations'] },
  { code: 'automatisations', path: '/config/automation/dashboard', ecran_id: 'config-automation', phrases: ['les automatisations', 'automatisations'] },
  { code: 'youtube', path: '', ecran_id: 'mur-youtube', kind: 'youtube', phrases: ['youtube', 'la vidéo', 'la video'] },
  { code: 'site_web', path: '', ecran_id: 'mur-site-web', kind: 'site_web', phrases: ['le site web', 'site web'] },
  { code: 'mur_carte_vents', path: '/lovelace/mur-carte-vents', ecran_id: 'mur-carte-vents', phrases: ['la carte des vents', 'carte des vents'] },
  { code: 'mur_carte_pm25', path: '/lovelace/mur-carte-pm25', ecran_id: 'mur-carte-pm25', phrases: ['la carte pm2 point 5', 'carte pm2.5', 'particules fines'] },
  { code: 'mur_carte_windy', path: '/lovelace/mur-carte-windy', ecran_id: 'mur-carte-windy', phrases: ['le radar pluie', 'radar pluie', 'windy'] },
  {
    code: 'mur_carte_meteo_locale',
    path: '/lovelace/mur-carte-meteo-locale',
    ecran_id: 'mur-carte-meteo-locale',
    phrases: ['la météo locale', 'météo locale', 'radar rain viewer', 'rain viewer'],
  },
  { code: 'mur_carte_vigilance_78', path: '/lovelace/mur-carte-vigilance-78', ecran_id: 'mur-carte-vigilance-78', phrases: ['la vigilance yvelines', 'vigilance 78'] },
  { code: 'mur_carte_vigilance_fr', path: '/lovelace/mur-carte-vigilance-fr', ecran_id: 'mur-carte-vigilance-fr', phrases: ['la vigilance nationale', 'vigilance france'] },
  { code: 'mur_carte_orages', path: '/lovelace/mur-carte-orages', ecran_id: 'mur-carte-orages', phrases: ['la carte des orages', 'carte des éclairs', 'orages'] },
  { code: 'mur_carte_vigicrues', path: '/lovelace/mur-carte-vigicrues', ecran_id: 'mur-carte-vigicrues', phrases: ['vigicrues', 'les crues'] },
  { code: 'mur_carte_nas_diaporama', path: '/lovelace/mur-carte-nas-diaporama', ecran_id: 'mur-carte-nas-diaporama', phrases: ['le diaporama nas', 'photos du nas'] },
  { code: 'mur_diapo_annaelle', path: '/lovelace/mur-carte-ambiancesphotos', ecran_id: 'mur-carte-ambiancesphotos', phrases: ['le diaporama annaelle', 'mariage annaelle'] },
  { code: 'mur_diapo_stephanie', path: '/lovelace/mur-carte-ambiancesphotos-stephanie', ecran_id: 'mur-carte-ambiancesphotos-stephanie', phrases: ['le diaporama stéphanie', 'mariage stéphanie'] },
  { code: 'mur_diapo_retro2025', path: '/lovelace/mur-carte-ambiancesphotos-retro2025', ecran_id: 'mur-carte-ambiancesphotos-retro2025', phrases: ['la rétrospective 2025', 'retro 2025'] },
  { code: 'mur_diapo_bestoff', path: '/lovelace/mur-carte-ambiancesphotos-bestoff', ecran_id: 'mur-carte-ambiancesphotos-bestoff', phrases: ['le best off', 'best off'] },
  { code: 'mur_diapo_humain', path: '/lovelace/mur-carte-ambiancesphotos-humain', ecran_id: 'mur-carte-ambiancesphotos-humain', phrases: ['le diaporama humain', 'humain'] },
  { code: 'mur_diapo_urbain', path: '/lovelace/mur-carte-ambiancesphotos-urbain', ecran_id: 'mur-carte-ambiancesphotos-urbain', phrases: ['le diaporama urbain', 'urbain'] },
  { code: 'mur_diapo_terrain', path: '/lovelace/mur-carte-ambiancesphotos-terrain', ecran_id: 'mur-carte-ambiancesphotos-terrain', phrases: ['le diaporama terrain', 'terrain'] },
  { code: 'mur_diapo_artistique', path: '/lovelace/mur-carte-ambiancesphotos-artistique', ecran_id: 'mur-carte-ambiancesphotos-artistique', phrases: ['le diaporama artistique', 'artistique'] },
  { code: 'mur_diapo_animal', path: '/lovelace/mur-carte-ambiancesphotos-animal', ecran_id: 'mur-carte-ambiancesphotos-animal', phrases: ['le diaporama animal', 'animal'] },
  { code: 'mur_diapo_paris', path: '/lovelace/mur-carte-ambiancesphotos-paris', ecran_id: 'mur-carte-ambiancesphotos-paris', phrases: ['le diaporama paris', 'paris'] },
  {
    code: 'mur_diapo_prive',
    path: '/lovelace/mur-carte-ambiancesphotos-prive-galerie',
    ecran_id: 'mur-carte-ambiancesphotos-prive-galerie',
    phrases: ['la galerie privée', 'galerie privée'],
  },
];

export function buildEcranListYaml() {
  const values = [];
  for (const r of MUR_VOICE_ROUTES) {
    for (const p of r.phrases) {
      values.push({ in: p, out: r.code });
    }
  }
  return values;
}