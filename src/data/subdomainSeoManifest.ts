import { getToolSeoManifest } from '@/data/toolSeoManifest';
import {
  PRODUCT_LANDING_CATALOG,
  getProductLandingByKey,
  getProductLandingOrigin,
} from '@/data/productLandingCatalog';
import { SITE_URL } from '@/utils/pageMetadata';

const UNIQUE_LANDING_KEYS = [
  ...new Set(PRODUCT_LANDING_CATALOG.map((entry) => entry.landingKey)),
] as const;

/** Clés des landings servies sur *.iahome.fr. */
export const SUBDOMAIN_LANDING_KEYS = UNIQUE_LANDING_KEYS;

export type SubdomainLandingKey = (typeof SUBDOMAIN_LANDING_KEYS)[number];

type SubdomainSeoConfig = {
  toolSlug: string;
  publicOrigin: string;
  siteName: string;
  extraKeywords?: string[];
};

const EXTRA_KEYWORDS: Partial<Record<string, string[]>> = {
  photobooth: ['photobooth.iahome.fr', 'photomaton événement'],
  'code-learning': ['code-learning.iahome.fr', 'apprendre à coder en ligne'],
  psitransfer: ['psitransfer.iahome.fr', 'envoi fichiers sécurisé'],
  metube: ['metube.iahome.fr', 'télécharger YouTube privé'],
  ruinedfooocus: ['ruinedfooocus.iahome.fr', 'génération image IA locale'],
  'resas-system': ['resas.iahome.fr', 'réservation matériel'],
  'apprendre-autrement': ['apprendre-autrement.iahome.fr', 'pédagogie différenciée'],
  reveil: ['reveil.iahome.fr', 'réveil connecté'],
  stablediffusion: ['stablediffusion.iahome.fr', 'text to image IA'],
  'detecteur-ia': ['detecteur-ia.iahome.fr', 'détection contenu IA'],
  favoris: ['favoris.iahome.fr', 'dashboard liens personnel'],
  tts: ['tts.iahome.fr', 'text to speech français'],
  pdf: ['pdf.iahome.fr', 'éditeur PDF en ligne'],
  administration: ['administration.iahome.fr', 'services publics France'],
  birefnet: ['birefnet.iahome.fr', 'supprimer fond image IA'],
  florence2: ['florence2.iahome.fr', 'vision language Microsoft'],
  homeassistant: ['homeassistant.iahome.fr', 'domotique open-source'],
  qrcodes: ['qrcodes.iahome.fr', 'qr code dynamique modifiable'],
};

function buildSeoConfig(landingKey: string): SubdomainSeoConfig {
  const entry = getProductLandingByKey(landingKey);
  if (!entry) {
    throw new Error(`Landing inconnue: ${landingKey}`);
  }
  const toolSlug = entry.slug === 'reveil' ? 'reveil-intelligent' : entry.slug;
  return {
    toolSlug,
    publicOrigin: getProductLandingOrigin(entry),
    siteName: `${entry.name} IAHome`,
    extraKeywords: EXTRA_KEYWORDS[landingKey] ?? [entry.host],
  };
}

const SUBDOMAIN_SEO_CONFIG = Object.fromEntries(
  SUBDOMAIN_LANDING_KEYS.map((key) => [key, buildSeoConfig(key)])
) as Record<SubdomainLandingKey, SubdomainSeoConfig>;

export type SubdomainSeoManifestEntry = {
  publicOrigin: string;
  siteName: string;
  keywords: string[];
  ogImage: string;
};

export function getSubdomainSeoManifest(key: SubdomainLandingKey): SubdomainSeoManifestEntry {
  const config = SUBDOMAIN_SEO_CONFIG[key];
  const tool = getToolSeoManifest(config.toolSlug);
  const baseKeywords = tool?.keywords ?? [];
  const keywords = [...new Set([...baseKeywords, ...(config.extraKeywords ?? [])])];
  const ogPath = tool?.ogImage ?? '/og-image.jpg';
  const ogImage = ogPath.startsWith('http') ? ogPath : `${SITE_URL}${ogPath}`;

  return {
    publicOrigin: config.publicOrigin,
    siteName: config.siteName,
    keywords,
    ogImage,
  };
}

export function isSubdomainLandingKey(value: string): value is SubdomainLandingKey {
  return (SUBDOMAIN_LANDING_KEYS as readonly string[]).includes(value);
}
