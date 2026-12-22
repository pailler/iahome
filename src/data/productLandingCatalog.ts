export type ProductLandingCatalogEntry = {
  slug: string;
  landingKey: string;
  host: string;
  name: string;
  /** Si défini, les chemins hors landing sont proxyfiés vers ce backend. */
  backendEnv?: string;
  backendFallback?: string;
  /** Chemins publics à proxyfier même sans jeton (QR vote, assets Gradio, etc.). */
  publicPathPrefixes?: string[];
};

/**
 * Catalogue des applications présentées sur iahome.fr.
 * Chaque entrée a une landing publique https://{host}/.
 */
export const PRODUCT_LANDING_CATALOG: ProductLandingCatalogEntry[] = [
  { slug: 'administration', landingKey: 'administration', host: 'administration.iahome.fr', name: 'Administration' },
  { slug: 'ai-detector', landingKey: 'detecteur-ia', host: 'detecteur-ia.iahome.fr', name: 'Détecteur IA' },
  {
    slug: 'animagine-xl',
    landingKey: 'animaginexl',
    host: 'animaginexl.iahome.fr',
    name: 'Animagine XL',
    backendEnv: 'ANIMAGINE_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7883',
  },
  { slug: 'apprendre-autrement', landingKey: 'apprendre-autrement', host: 'apprendre-autrement.iahome.fr', name: 'Apprendre autrement' },
  {
    slug: 'birefnet',
    landingKey: 'birefnet',
    host: 'birefnet.iahome.fr',
    name: 'BiRefNet',
    backendEnv: 'BIREFNET_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7882',
  },
  { slug: 'code-learning', landingKey: 'code-learning', host: 'code-learning.iahome.fr', name: 'Apprendre à coder' },
  {
    slug: 'cogstudio',
    landingKey: 'cogstudio',
    host: 'cogstudio.iahome.fr',
    name: 'CogStudio',
    backendEnv: 'COGSTUDIO_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8080',
  },
  {
    slug: 'comfyui',
    landingKey: 'comfyui',
    host: 'comfyui.iahome.fr',
    name: 'ComfyUI',
    backendEnv: 'COMFYUI_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8188',
  },
  {
    slug: 'cv-generator',
    landingKey: 'cv-generator',
    host: 'cv.iahome.fr',
    name: 'Générateur de CV',
  },
  { slug: 'favoris', landingKey: 'favoris', host: 'favoris.iahome.fr', name: 'Favoris' },
  {
    slug: 'florence-2',
    landingKey: 'florence2',
    host: 'florence2.iahome.fr',
    name: 'Florence 2',
    backendEnv: 'FLORENCE2_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7884',
  },
  { slug: 'hi3dgen', landingKey: 'hi3dgen', host: 'hi3dgen.iahome.fr', name: 'Hi3DGen' },
  { slug: 'home-assistant', landingKey: 'homeassistant', host: 'homeassistant.iahome.fr', name: 'Home Assistant' },
  { slug: 'hunyuan3d', landingKey: 'hunyuan3d', host: 'hunyuan3d.iahome.fr', name: 'Hunyuan3D' },
  {
    slug: 'librespeed',
    landingKey: 'librespeed',
    host: 'librespeed.iahome.fr',
    name: 'LibreSpeed',
    backendEnv: 'LIBRESPEED_INTERNAL_URL',
    backendFallback: 'http://librespeed-iahome:80',
  },
  {
    slug: 'meeting-reports',
    landingKey: 'meeting-reports',
    host: 'meeting-reports.iahome.fr',
    name: 'Meeting Reports',
    backendEnv: 'MEETING_REPORTS_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:3050',
  },
  { slug: 'metube', landingKey: 'metube', host: 'metube.iahome.fr', name: 'MeTube' },
  {
    slug: 'musetalk',
    landingKey: 'musetalk',
    host: 'musetalk.iahome.fr',
    name: 'MuseTalk',
    backendEnv: 'MUSETALK_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7886',
  },
  {
    slug: 'pdf',
    landingKey: 'pdf',
    host: 'pdf.iahome.fr',
    name: 'PDF+',
    backendEnv: 'PDF_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8086',
  },
  {
    slug: 'photo-vivante',
    landingKey: 'photo-vivante',
    host: 'photo-vivante.iahome.fr',
    name: 'Photo vivante',
    backendEnv: 'PHOTO_VIVANTE_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7887',
  },
  { slug: 'photobooth', landingKey: 'photobooth', host: 'photobooth.iahome.fr', name: 'Photobooth' },
  {
    slug: 'photomaker',
    landingKey: 'photomaker',
    host: 'photomaker.iahome.fr',
    name: 'PhotoMaker',
    backendEnv: 'PHOTOMAKER_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:7881',
  },
  {
    slug: 'prompt-generator',
    landingKey: 'prompt-generator',
    host: 'prompt-generator.iahome.fr',
    name: 'Générateur de prompts',
    backendEnv: 'PROMPT_GENERATOR_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:3002',
  },
  { slug: 'psitransfer', landingKey: 'psitransfer', host: 'psitransfer.iahome.fr', name: 'PsiTransfer' },
  { slug: 'qrcodes', landingKey: 'qrcodes', host: 'qrcodes.iahome.fr', name: 'QR Codes' },
  { slug: 'resas-system', landingKey: 'resas-system', host: 'resas.iahome.fr', name: 'Resas System' },
  { slug: 'reveil', landingKey: 'reveil', host: 'reveil.iahome.fr', name: 'Réveil' },
  { slug: 'reveil-intelligent', landingKey: 'reveil', host: 'reveil.iahome.fr', name: 'Réveil intelligent' },
  { slug: 'ruinedfooocus', landingKey: 'ruinedfooocus', host: 'ruinedfooocus.iahome.fr', name: 'RuinedFooocus' },
  { slug: 'sentinelle-numerique', landingKey: 'sentinelle-numerique', host: 'sentinelle-numerique.iahome.fr', name: 'Sentinelle numérique' },
  { slug: 'stablediffusion', landingKey: 'stablediffusion', host: 'stablediffusion.iahome.fr', name: 'Stable Diffusion' },
  {
    slug: 'tts',
    landingKey: 'tts',
    host: 'tts.iahome.fr',
    name: 'TTS',
    backendEnv: 'TTS_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8101',
  },
  {
    slug: 'voice-isolation',
    landingKey: 'voice-isolation',
    host: 'voice-isolation.iahome.fr',
    name: 'Isolation vocale',
    backendEnv: 'VOICE_ISOLATION_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8100',
  },
  {
    slug: 'vote',
    landingKey: 'vote',
    host: 'vote.iahome.fr',
    name: 'Vote',
    backendEnv: 'VOTE_INTERNAL_URL',
    backendFallback: 'http://iahome-vote:7890',
    publicPathPrefixes: ['/vote.html', '/admin.html', '/results.html', '/api/', '/health'],
  },
  {
    slug: 'whisper',
    landingKey: 'whisper',
    host: 'whisper.iahome.fr',
    name: 'Whisper',
    backendEnv: 'WHISPER_INTERNAL_URL',
    backendFallback: 'http://host.docker.internal:8093',
  },
];

const CATALOG_BY_SLUG = new Map(PRODUCT_LANDING_CATALOG.map((entry) => [entry.slug, entry]));
const CATALOG_BY_HOST = new Map<string, ProductLandingCatalogEntry>();
const CATALOG_BY_LANDING_KEY = new Map<string, ProductLandingCatalogEntry>();

for (const entry of PRODUCT_LANDING_CATALOG) {
  CATALOG_BY_HOST.set(entry.host, entry);
  CATALOG_BY_HOST.set(`www.${entry.host}`, entry);
  if (!CATALOG_BY_LANDING_KEY.has(entry.landingKey)) {
    CATALOG_BY_LANDING_KEY.set(entry.landingKey, entry);
  }
}

export const PRODUCT_LANDING_HOSTS = [
  ...new Set(PRODUCT_LANDING_CATALOG.flatMap((entry) => [entry.host, `www.${entry.host}`])),
] as const;

export function getProductLandingBySlug(slug: string): ProductLandingCatalogEntry | undefined {
  return CATALOG_BY_SLUG.get(slug);
}

export function getProductLandingByHost(host: string): ProductLandingCatalogEntry | undefined {
  return CATALOG_BY_HOST.get(host);
}

export function getProductLandingByKey(landingKey: string): ProductLandingCatalogEntry | undefined {
  return CATALOG_BY_LANDING_KEY.get(landingKey);
}

export function getProductLandingOrigin(entry: ProductLandingCatalogEntry): string {
  return `https://${entry.host}`;
}

export function getProductLandingCardUrl(entry: ProductLandingCatalogEntry): string {
  return `https://iahome.fr/card/${entry.slug === 'reveil' ? 'reveil-intelligent' : entry.slug}`;
}

export function resolveProductLandingBackend(entry: ProductLandingCatalogEntry): string | null {
  if (!entry.backendFallback && !entry.backendEnv) return null;
  const fromEnv = entry.backendEnv ? process.env[entry.backendEnv] : undefined;
  return (fromEnv || entry.backendFallback || '').replace(/\/$/, '') || null;
}
