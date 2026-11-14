// Met à jour la vue Lovelace path=pi (dashboard Aperçu) via l'API WS (persistant).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const HA_URL = process.env.HA_URL || 'http://192.168.1.51:8123';
const nasMurDiapoUrl = () => `${HA_URL.replace(/\/$/, '')}/local/mural-nas-diaporama.html`;

function nasDiapoPhotoCount() {
  const candidates = [
    process.env.HA_WWW_NAS_DIR,
    '\\\\192.168.1.51\\config\\www\\nas-diaporama',
    join(process.cwd(), '..', 'rasp5-ha-kiosk', 'home-assistant', 'www', 'nas-diaporama'),
  ].filter(Boolean);
  for (const dir of candidates) {
    const manifestPath = join(dir, '..', 'nas-diaporama-manifest.json');
    if (!existsSync(manifestPath)) continue;
    try {
      const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
      return (m.images || m.photos || []).length;
    } catch {
      /* ignore */
    }
  }
  return 0;
}
const envHa = readFileSync('.env.home-assistant', 'utf8');
const token = (envHa.match(/^API_ACCESS_TOKEN=(.*)$/m) || [])[1]?.trim();
const AMBIANCES_PRIVATE_CODE = (envHa.match(/^AMBIANCES_PRIVATE_GALLERY_CODE=(.*)$/m) || [])[1]?.trim() || '';
if (!token) {
  console.error('API_ACCESS_TOKEN manquant (.env.home-assistant)');
  process.exit(1);
}

const ambiancesDiapoUrl = (film) => {
  if (film === 'private') {
    const q = AMBIANCES_PRIVATE_CODE ? `?access_code=${encodeURIComponent(AMBIANCES_PRIVATE_CODE)}` : '';
    return `https://ambiancesphotos.fr/private/mur-diaporama.html${q}`;
  }
  return `https://ambiancesphotos.fr/mur-diaporama.html?film=${encodeURIComponent(film)}`;
};

const cardTint = (accent, accent2) => ({
  style:
    `ha-card {\n` +
    `  border-radius: 18px;\n` +
    `  border-left: 5px solid ${accent};\n` +
    `  background: linear-gradient(145deg, ${accent}28 0%, ${accent2 || accent}12 45%, var(--card-background-color) 100%);\n` +
    `  box-shadow: 0 4px 14px ${accent}22;\n` +
    `}\n` +
    `.card-header {\n  color: ${accent};\n  font-weight: 600;\n}\n`,
});

const sectionBanner = (primary, secondary, icon, iconColor, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary,
  secondary,
  icon,
  icon_color: iconColor,
  layout: 'horizontal',
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 20px;\n` +
      `  background: linear-gradient(135deg, ${accent} 0%, ${accent2} 100%);\n` +
      `  color: white;\n` +
      `}\n` +
      `mushroom-state-info {\n  --icon-color: white !important;\n  --primary-text-color: white;\n  --secondary-text-color: rgba(255,255,255,0.85);\n}\n`,
  },
});

const entityTable = (title, entities, accent, accent2) => ({
  type: 'entities',
  title,
  show_header_toggle: false,
  state_color: true,
  entities,
  card_mod: cardTint(accent, accent2),
});

// Couleurs par fonction : rouge Vidéo · vert HDMI · violet Bose · cyan Écran
const C = {
  video: ['#e63946', '#c1121f'],
  hdmi: ['#2a9d8f', '#1d6f63'],
  bose: ['#7b5cff', '#5a3fd4'],
  screen: ['#0ea5e9', '#0369a1'],
  nav: ['#f59e0b', '#d97706'],
  web: ['#6366f1', '#4f46e5'],
  wind: ['#38bdf8', '#0284c7'],
  pm25: ['#a78bfa', '#7c3aed'],
  rain: ['#14b8a6', '#0f766e'],
  alert: ['#ef4444', '#b91c1c'],
  storm: ['#eab308', '#ca8a04'],
  water: ['#2563eb', '#1e40af'],
  photo: ['#ec4899', '#9d174d'],
  header: ['#22c55e', '#15803d'],
};

/** Boutons diaporamas : Mariages, séries site, espace privé */
const buildMurDiapoCards = () => {
  const defs = [
    { path: 'mur-carte-ambiancesphotos', slug: 'annaelle', sub: 'Mariages', film: 'annaelle', viewTitle: 'Mariage Annaëlle', buttonName: 'Diaporama mariage Annaëlle', icon: 'mdi:image-multiple' },
    { path: 'mur-carte-ambiancesphotos-stephanie', slug: 'stephanie', sub: 'Mariages', film: 'stephanie', viewTitle: 'Stéphanie & David', buttonName: 'Diaporama mariage Stéphanie & David', icon: 'mdi:camera-burst' },
    { path: 'mur-carte-ambiancesphotos-retro2025', slug: 'retro2025', sub: 'Mariages', film: 'retro2025', viewTitle: 'Rétrospective 2025', buttonName: 'Diaporama rétrospective 2025', icon: 'mdi:calendar-star' },
    { path: 'mur-carte-ambiancesphotos-bestoff', slug: 'bestoff', sub: 'Mariages', film: 'bestoff', viewTitle: 'Best off', buttonName: 'Diaporama Best off', icon: 'mdi:star-shooting' },
    { slug: 'humain', sub: 'Séries photo', film: 'humain', viewTitle: 'Humain', buttonName: 'Diaporama Humain', icon: 'mdi:account-outline' },
    { slug: 'urbain', sub: 'Séries photo', film: 'urbain', viewTitle: 'Urbain', buttonName: 'Diaporama Urbain', icon: 'mdi:city' },
    { slug: 'terrain', sub: 'Séries photo', film: 'terrain', viewTitle: 'Terrain', buttonName: 'Diaporama Terrain', icon: 'mdi:pine-tree' },
    { slug: 'artistique', sub: 'Séries photo', film: 'artistique', viewTitle: 'Artistique', buttonName: 'Diaporama Artistique', icon: 'mdi:palette' },
    { slug: 'animal', sub: 'Séries photo', film: 'animal', viewTitle: 'Animal', buttonName: 'Diaporama Animal', icon: 'mdi:paw' },
    { slug: 'paris', sub: 'Séries photo', film: 'paris', viewTitle: 'Paris', buttonName: 'Diaporama Paris', icon: 'mdi:city-variant' },
    {
      slug: 'prive-galerie',
      sub: 'Espace privé',
      viewTitle: 'Galerie privée (NAS)',
      buttonName: 'Diaporama galerie privée (NAS)',
      icon: 'mdi:lock-outline',
      iframeUrl: nasMurDiapoUrl(),
      iframeLabel: 'Photos /local/nas-diaporama',
    },
  ];
  return defs.map((d) => {
    const path = d.path || `mur-carte-ambiancesphotos-${d.slug}`;
    return {
      path,
      group: 'Ambiances Photos',
      diapoSub: d.sub,
      accent: C.photo,
      viewTitle: `Mur — ${d.viewTitle}`,
      iframeLabel: d.viewTitle,
      buttonName: `${d.buttonName} (plein écran)`,
      icon: d.icon,
      iframeUrl: d.iframeUrl || ambiancesDiapoUrl(d.film),
    };
  });
};

const activeBlinkStyle = (trackId, accent) =>
  `{% if states('input_text.mural_ecran_actif') == '${trackId}' %}\n` +
  `ha-card {\n` +
  `  animation: mur-active-pulse 1.15s ease-in-out infinite;\n` +
  `  border: 2px solid ${accent} !important;\n` +
  `  box-shadow: 0 0 22px ${accent}aa;\n` +
  `}\n` +
  `{% endif %}\n` +
  `@keyframes mur-active-pulse {\n` +
  `  0%, 100% { opacity: 1; filter: brightness(1); }\n` +
  `  50% { opacity: 0.92; filter: brightness(1.12); }\n` +
  `}\n`;

/** Carte navigable : clignote si c’est l’écran affiché sur le mur. */
const murNavMushroom = (primary, secondary, icon, lovelacePath, trackId, accent, accent2) => ({
  type: 'custom:mushroom-template-card',
  primary,
  secondary: secondary || '',
  icon,
  icon_color: accent,
  layout: 'horizontal',
  tap_action: {
    action: 'call-service',
    service: 'script.mural_naviguer_mur',
    data: { path: lovelacePath, ecran_id: trackId },
  },
  card_mod: {
    style: cardTint(accent, accent2).style + activeBlinkStyle(trackId, accent),
  },
});

/** Vue Lovelace panel : une carte iframe = tout l’écran du mur (via Chromium HA). */
const murFullscreenView = ({ path, viewTitle, icon, iframeUrl, iframeLabel }) => ({
  title: viewTitle,
  path,
  icon,
  theme: 'noctis',
  subview: true,
  type: 'panel',
  cards: [
    {
      type: 'iframe',
      url: iframeUrl,
      aspect_ratio: '100%',
      title: iframeLabel || viewTitle,
      card_mod: {
        style: `ha-card {
  height: calc(100vh - 48px);
  margin: 0;
  border: none;
  box-shadow: none;
  background: #000;
}
ha-card iframe {
  width: 100% !important;
  height: 100% !important;
  min-height: calc(100vh - 56px);
  border: 0;
}
`,
      },
    },
  ],
});

/**
 * Cartes plein écran mur : chaque entrée crée une vue Lovelace + un bouton Pi.
 * path sans slash (ex. mur-carte-vents) → navigation /lovelace/mur-carte-vents
 */
const MUR_FULLSCREEN_CARDS = [
  {
    path: 'mur-carte-vents',
    group: 'Vents & perturbations',
    accent: C.wind,
    viewTitle: 'Mur — carte des vents',
    iframeLabel: 'Earth nullschool — vents',
    buttonName: 'Afficher la carte des vents (plein écran)',
    icon: 'mdi:weather-windy',
    iframeUrl:
      'https://earth.nullschool.net/fr/#current/wind/surface/level/orthographic=-352.80,38.32,757',
  },
  {
    path: 'mur-carte-pm25',
    group: 'Qualité de l’air',
    accent: C.pm25,
    viewTitle: 'Mur — particules fines',
    iframeLabel: 'PM2.5',
    buttonName: 'Afficher la carte PM2.5 (plein écran)',
    icon: 'mdi:blur',
    iframeUrl:
      'https://earth.nullschool.net/fr/#current/particulates/surface/level/overlay=pm2.5/orthographic=-353.01,42.72,659/loc=12.902,38.341',
  },
  {
    path: 'mur-carte-windy',
    group: 'Pluie & prévisions',
    accent: C.rain,
    viewTitle: 'Mur — radar pluie Windy',
    iframeLabel: 'Windy',
    buttonName: 'Afficher le radar pluie (plein écran)',
    icon: 'mdi:weather-pouring',
    iframeUrl:
      'https://embed.windy.com/embed2.html?lat=48.862&lon=2.174&detailLat=48.414&detailLon=2.132&width=650&height=450&zoom=8&level=surface&overlay=rainAccu&product=ecmwf&menu=&message=true&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=km%2Fh&metricTemp=%C2%B0C&radarRange=-1',
  },
  {
    path: 'mur-carte-vigilance-78',
    group: 'Alertes officielles',
    accent: C.alert,
    viewTitle: 'Mur — vigilance 78',
    iframeLabel: 'Météo-France Yvelines',
    buttonName: 'Afficher la vigilance Yvelines (plein écran)',
    icon: 'mdi:alert',
    iframeUrl: 'https://vigilance.meteofrance.fr/fr/widget-vigilance/vigilance-departement/78',
  },
  {
    path: 'mur-carte-vigilance-fr',
    group: 'Alertes officielles',
    accent: C.alert,
    viewTitle: 'Mur — vigilance France',
    iframeLabel: 'Météo-France',
    buttonName: 'Afficher la vigilance nationale (plein écran)',
    icon: 'mdi:map',
    iframeUrl: 'https://vigilance.meteofrance.fr/fr/widget-vigilance/vigilance',
  },
  {
    path: 'mur-carte-orages',
    group: 'Orages en direct',
    accent: C.storm,
    viewTitle: 'Mur — carte des orages',
    iframeLabel: 'Blitzortung',
    buttonName: 'Afficher la carte des éclairs (plein écran)',
    icon: 'mdi:lightning-bolt',
    iframeUrl: 'https://map.blitzortung.org/#11.6/48.8277/2.1172',
  },
  {
    path: 'mur-carte-vigicrues',
    group: 'Crues & eau',
    accent: C.water,
    viewTitle: 'Mur — Vigicrues',
    iframeLabel: 'Crues',
    buttonName: 'Afficher Vigicrues (plein écran)',
    icon: 'mdi:waves',
    iframeUrl: 'https://www.vigicrues.gouv.fr/',
  },
  ...buildMurDiapoCards(),
  {
    path: 'mur-carte-nas-diaporama',
    group: 'Ambiances Photos',
    diapoSub: 'Photos NAS',
    accent: C.header,
    viewTitle: 'Mur — photos NAS (plein écran)',
    iframeLabel: 'Dossier /local/nas-diaporama',
    buttonName: `Afficher le diaporama des photos du NAS (${nasDiapoPhotoCount() || '?'} photos)`,
    icon: 'mdi:nas',
    iframeUrl: nasMurDiapoUrl(),
  },
];

const groupMurCardsToRows = (cards) =>
  Object.values(
    cards.reduce((acc, card) => {
      const key = card.group;
      if (!acc[key]) acc[key] = { title: card.group, accent: card.accent, items: [] };
      acc[key].items.push({
        name: card.buttonName,
        icon: card.icon,
        path: `/lovelace/${card.path}`,
        trackId: card.path,
      });
      return acc;
    }, {}),
  );

const MUR_MAP_GROUPS = new Set(['Vents & perturbations', 'Qualité de l’air', 'Pluie & prévisions']);
const MUR_ALERT_GROUPS = new Set(['Alertes officielles', 'Orages en direct', 'Crues & eau']);
const MUR_DIAPO_CARDS = MUR_FULLSCREEN_CARDS.filter((c) => c.group === 'Ambiances Photos');
const MUR_MAP_CARDS = MUR_FULLSCREEN_CARDS.filter((c) => MUR_MAP_GROUPS.has(c.group));
const MUR_ALERT_CARDS = MUR_FULLSCREEN_CARDS.filter((c) => MUR_ALERT_GROUPS.has(c.group));
const MUR_MAP_ROWS = groupMurCardsToRows(MUR_MAP_CARDS);
const MUR_ALERT_ROWS = groupMurCardsToRows(MUR_ALERT_CARDS);
const MUR_DIAPO_ROWS = groupMurCardsToRows(MUR_DIAPO_CARDS);
const MUR_DIAPO_SUB_ORDER = ['Photos NAS', 'Mariages', 'Séries photo', 'Espace privé'];

const diapoPiCards = () =>
  MUR_DIAPO_SUB_ORDER.flatMap((sub) => {
    const items = MUR_DIAPO_CARDS.filter((c) => c.diapoSub === sub);
    if (!items.length) return [];
    return [
      {
        type: 'markdown',
        content: `**${sub}**`,
        card_mod: { style: 'ha-card { background: transparent; box-shadow: none; padding: 4px 0 0; }\n' },
      },
      ...items.map((card) =>
        murNavMushroom(
          card.buttonName.replace(' (plein écran)', ''),
          sub,
          card.icon,
          `/lovelace/${card.path}`,
          card.path,
          C.photo[0],
          C.photo[1],
        ),
      ),
    ];
  });

/** Colonne desktop : fond + bordure bien distincts (sections 4 colonnes). */
const zoneColumn = (accent, accent2, cards) => ({
  type: 'vertical-stack',
  card_mod: {
    style:
      `ha-card {\n` +
      `  border-radius: 22px;\n` +
      `  border: 2px solid ${accent}66;\n` +
      `  border-top: 6px solid ${accent};\n` +
      `  background: linear-gradient(165deg, ${accent}30 0%, ${accent2}14 28%, var(--card-background-color) 72%);\n` +
      `  box-shadow: inset 0 0 0 1px ${accent}22, 0 8px 24px ${accent}18;\n` +
      `  padding: 10px 8px 14px;\n` +
      `  min-height: 120px;\n` +
      `}\n`,
  },
  cards,
});

const navStackFromRows = (rows) =>
  rows.flatMap((group) => [
    {
      type: 'markdown',
      content: `**${group.title}**`,
      card_mod: { style: 'ha-card { background: transparent; box-shadow: none; padding: 0 4px; }\n' },
    },
    ...group.items.map((item) =>
      murNavMushroom(
        item.name,
        'Afficher sur le mur',
        item.icon,
        item.path,
        item.trackId,
        group.accent[0],
        group.accent[1],
      ),
    ),
  ]);

const MUR_VUES = [
  { name: 'Dashboard principal', icon: 'mdi:home', path: '/lovelace/dashboard-principal', trackId: 'dashboard-principal' },
  { name: 'Carte météo complète', icon: 'mdi:weather-partly-cloudy', path: '/lovelace/meteo', trackId: 'meteo' },
  { name: 'Plan 3D de l’appartement', icon: 'mdi:rotate-3d', path: '/lovelace/floorplan', trackId: 'floorplan' },
  { name: 'Lumières (ON/OFF)', icon: 'mdi:lightbulb-group', path: '/lovelace/lumieres', trackId: 'lumieres' },
  { name: 'Sécurité & caméras', icon: 'mdi:shield-home', path: '/lovelace/securite', trackId: 'securite' },
  { name: 'Surveillance NAS', icon: 'mdi:nas', path: '/lovelace/nas', trackId: 'nas' },
  { name: 'Musique', icon: 'mdi:music', path: '/lovelace/musique', trackId: 'musique' },
  {
    name: 'Music Assistant',
    icon: 'mdi:music-box-multiple',
    path: '/d5369777_music_assistant',
    trackId: 'music-assistant',
    secondary: 'Panneau Home Assistant',
  },
  {
    name: 'Intégrations',
    icon: 'mdi:puzzle',
    path: '/config/integrations',
    trackId: 'config-integrations',
    secondary: 'Panneau Home Assistant',
  },
  {
    name: 'Automatisations',
    icon: 'mdi:robot',
    path: '/config/automation/dashboard',
    trackId: 'config-automation',
    secondary: 'Panneau Home Assistant',
  },
];

const PI_VIEW = {
  title: 'Pi',
  path: 'pi',
  icon: 'mdi:cellphone-link',
  theme: 'ios-dark-mode',
  type: 'sections',
  max_columns: 4,
  sections: [
    {
      type: 'grid',
      column_span: 4,
      cards: [
        murNavMushroom(
          'Accueil mur (ecranmural)',
          'Piloter le mur — Raspberry Pi 5',
          'mdi:view-dashboard',
          '/lovelace/ecranmural',
          'ecranmural',
          C.header[0],
          C.header[1],
        ),
      ],
    },
    {
      type: 'grid',
      column_span: 4,
      cards: [
        {
          type: 'horizontal-stack',
          card_mod: {
            style: 'ha-card { background: transparent; box-shadow: none; border: none; }\n',
          },
          cards: [
            entityTable(
              'Son HDMI (mur)',
              [
                { entity: 'sensor.mural_pi_hdmi_volume', name: 'Volume actuel' },
                {
                  entity: 'input_number.mural_pi_hdmi_volume',
                  name: 'Régler',
                  type: 'custom:slider-entity-row',
                  full_row: true,
                },
                {
                  type: 'button',
                  name: 'Couper le son',
                  icon: 'mdi:volume-off',
                  icon_height: '28px',
                  tap_action: {
                    action: 'call-service',
                    service: 'rest_command.rasp5_kiosk_set_pi_mute',
                    data: { muted: true },
                  },
                },
                {
                  type: 'button',
                  name: 'Rétablir le son',
                  icon: 'mdi:volume-high',
                  icon_height: '28px',
                  tap_action: {
                    action: 'call-service',
                    service: 'rest_command.rasp5_kiosk_set_pi_mute',
                    data: { muted: false },
                  },
                },
              ],
              C.hdmi[0],
              C.hdmi[1],
            ),
            {
              type: 'entities',
              title: 'Bose Bluetooth (Pi)',
              show_header_toggle: false,
              entities: [
                {
                  entity: 'input_boolean.mural_pi_bluetooth_bose',
                  name: 'Son mur → Bose (Bluetooth)',
                },
              ],
              card_mod: {
                style:
                  'ha-card { border-radius: 18px; border-left: 5px solid #0ea5e9; height: 100%; }\n.card-header { color: #0ea5e9; }\n',
              },
            },
            entityTable(
              'Volume Bose',
              [
                { entity: 'sensor.mural_bose_volume', name: 'Niveau actuel' },
                {
                  entity: 'input_number.mural_bose_volume',
                  name: 'Régler',
                  type: 'custom:slider-entity-row',
                  full_row: true,
                },
              ],
              C.bose[0],
              C.bose[1],
            ),
          ],
        },
      ],
    },
  ],
};

const piColumnVideo = zoneColumn(C.video[0], C.video[1], [
  sectionBanner('Vidéos & son', 'Colonne 1 · YouTube', 'mdi:youtube', 'white', C.video[0], C.video[1]),
  {
    type: 'entities',
    title: 'Lien YouTube',
    show_header_toggle: false,
    entities: [{ entity: 'input_text.mural_youtube_url', name: 'Coller le lien YouTube ici' }],
    card_mod: {
      style: cardTint(C.video[0], C.video[1]).style + activeBlinkStyle('mur-youtube', C.video[0]),
    },
  },
  {
    type: 'custom:mushroom-template-card',
    primary: 'Envoyer la vidéo sur le mur',
    secondary: 'Lance YouTube sur le Pi',
    icon: 'mdi:play-circle',
    icon_color: 'red',
    layout: 'horizontal',
    tap_action: {
      action: 'call-service',
      service: 'script.mural_afficher_youtube_lovelace',
    },
    card_mod: {
      style: cardTint(C.video[0], C.video[1]).style + activeBlinkStyle('mur-youtube', C.video[0]),
    },
  },
  {
    type: 'entities',
    title: 'Ouvrir un site web sur le mur',
    show_header_toggle: false,
    entities: [{ entity: 'input_text.mural_site_web_url', name: 'Adresse du site (https://…)' }],
    card_mod: {
      style: cardTint(C.web[0], C.web[1]).style + activeBlinkStyle('mur-site-web', C.web[0]),
    },
  },
  {
    type: 'custom:mushroom-template-card',
    primary: 'Afficher le site sur le mur',
    secondary: 'Plein écran sur le Raspberry Pi',
    icon: 'mdi:web',
    icon_color: 'indigo',
    layout: 'horizontal',
    tap_action: {
      action: 'call-service',
      service: 'script.mural_afficher_site_web_lovelace',
    },
    card_mod: {
      style: cardTint(C.web[0], C.web[1]).style + activeBlinkStyle('mur-site-web', C.web[0]),
    },
  },
]);

PI_VIEW.sections.push(
  { type: 'grid', column_span: 4, cards: [piColumnVideo] },
  {
    type: 'grid',
    column_span: 4,
    cards: [
      zoneColumn(C.nav[0], C.nav[1], [
        sectionBanner('Dashboards HA', 'Colonne 2', 'mdi:view-dashboard', 'white', C.nav[0], C.nav[1]),
        ...MUR_VUES.map((v) =>
          murNavMushroom(
            v.name,
            v.secondary || 'Vue Home Assistant',
            v.icon,
            v.path,
            v.trackId,
            C.nav[0],
            C.nav[1],
          ),
        ),
      ]),
    ],
  },
  {
    type: 'grid',
    column_span: 4,
    cards: [
      zoneColumn(C.web[0], C.web[1], [
        sectionBanner('Cartes plein écran', 'Colonne 3', 'mdi:earth', 'white', C.web[0], C.web[1]),
        { type: 'vertical-stack', cards: navStackFromRows(MUR_MAP_ROWS) },
        {
          type: 'markdown',
          content: '**Alertes**',
          card_mod: { style: 'ha-card { background: transparent; box-shadow: none; }\n' },
        },
        { type: 'vertical-stack', cards: navStackFromRows(MUR_ALERT_ROWS) },
      ]),
    ],
  },
  {
    type: 'grid',
    column_span: 4,
    cards: [
      zoneColumn(C.photo[0], C.photo[1], [
        sectionBanner('Diaporamas', 'NAS · mariages · séries Ambiances', 'mdi:image-multiple', 'white', C.photo[0], C.photo[1]),
        ...diapoPiCards(),
      ]),
    ],
  },
);

const ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket');
const queue = new Map();
let msgId = 0;

await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true });
  ws.addEventListener('error', () => rej(new Error('ws error')), { once: true });
});

await new Promise((res, rej) => {
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: token }));
    if (msg.type === 'auth_ok') res();
    if (msg.type === 'auth_invalid') rej(new Error('auth_invalid'));
    if (msg.id && queue.has(msg.id)) {
      const { res: r, rej: rj } = queue.get(msg.id);
      queue.delete(msg.id);
      msg.success === false ? rj(new Error(JSON.stringify(msg.error))) : r(msg.result);
    }
  });
});

const cmd = (type, payload = {}) => {
  const id = ++msgId;
  return new Promise((res, rej) => {
    queue.set(id, { res, rej });
    ws.send(JSON.stringify({ id, type, ...payload }));
  });
};

const url_path = 'lovelace';
let cfg = await cmd('lovelace/config', { url_path, force: true });
const views = cfg.views || [];
const idx = views.findIndex((v) => v.path === 'pi');
if (idx < 0) {
  views.push(PI_VIEW);
  console.log('Vue pi créée');
} else {
  views[idx] = { ...views[idx], ...PI_VIEW };
  console.log('Vue pi mise à jour (index', idx + ')');
}

for (const card of MUR_FULLSCREEN_CARDS) {
  const view = murFullscreenView(card);
  const vIdx = views.findIndex((v) => v.path === card.path);
  if (vIdx < 0) {
    views.push(view);
    console.log('Vue mur créée:', card.path);
  } else {
    views[vIdx] = view;
    console.log('Vue mur MAJ:', card.path);
  }
}

cfg.views = views;
await cmd('lovelace/config/save', { url_path, config: cfg });
console.log('Enregistré via API — ouvrir', `${HA_URL}/lovelace/pi`);
ws.close();
