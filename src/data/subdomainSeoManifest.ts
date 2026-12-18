import { getToolSeoManifest } from '@/data/toolSeoManifest';
import {
  ADMINISTRATION_PUBLIC_ORIGIN,
  APPRENDRE_AUTREMENT_PUBLIC_ORIGIN,
  BIREFNET_PUBLIC_ORIGIN,
  CODE_LEARNING_PUBLIC_ORIGIN,
  DETECTEUR_IA_PUBLIC_ORIGIN,
  FAVORIS_PUBLIC_ORIGIN,
  FLORENCE2_PUBLIC_ORIGIN,
  HOMEASSISTANT_PUBLIC_ORIGIN,
  METUBE_PUBLIC_ORIGIN,
  QRCODES_PUBLIC_ORIGIN,
  PDF_PUBLIC_ORIGIN,
  PHOTOBOOTH_PUBLIC_ORIGIN,
  PSITRANSFER_PUBLIC_ORIGIN,
  RESAS_SYSTEM_PUBLIC_ORIGIN,
  REVEIL_PUBLIC_ORIGIN,
  RUINEDFOOOCUS_PUBLIC_ORIGIN,
  STABLEDIFFUSION_PUBLIC_ORIGIN,
  TTS_PUBLIC_ORIGIN,
} from '@/utils/productLandingHosts';
import { SITE_URL } from '@/utils/pageMetadata';

/** Clés des landings servies sur *.iahome.fr (16 apps du menu admin). */
export const SUBDOMAIN_LANDING_KEYS = [
  'photobooth',
  'code-learning',
  'psitransfer',
  'metube',
  'ruinedfooocus',
  'resas-system',
  'apprendre-autrement',
  'reveil',
  'stablediffusion',
  'detecteur-ia',
  'favoris',
  'tts',
  'pdf',
  'administration',
  'birefnet',
  'florence2',
  'homeassistant',
  'qrcodes',
] as const;

export type SubdomainLandingKey = (typeof SUBDOMAIN_LANDING_KEYS)[number];

type SubdomainSeoConfig = {
  toolSlug: string;
  publicOrigin: string;
  siteName: string;
  extraKeywords?: string[];
};

const SUBDOMAIN_SEO_CONFIG: Record<SubdomainLandingKey, SubdomainSeoConfig> = {
  photobooth: {
    toolSlug: 'photobooth',
    publicOrigin: PHOTOBOOTH_PUBLIC_ORIGIN,
    siteName: 'Photobooth IAHome',
    extraKeywords: ['photobooth.iahome.fr', 'photomaton événement'],
  },
  'code-learning': {
    toolSlug: 'code-learning',
    publicOrigin: CODE_LEARNING_PUBLIC_ORIGIN,
    siteName: 'Code Learning IAHome',
    extraKeywords: ['code-learning.iahome.fr', 'apprendre à coder en ligne'],
  },
  psitransfer: {
    toolSlug: 'psitransfer',
    publicOrigin: PSITRANSFER_PUBLIC_ORIGIN,
    siteName: 'PsiTransfer IAHome',
    extraKeywords: ['psitransfer.iahome.fr', 'envoi fichiers sécurisé'],
  },
  metube: {
    toolSlug: 'metube',
    publicOrigin: METUBE_PUBLIC_ORIGIN,
    siteName: 'MeTube IAHome',
    extraKeywords: ['metube.iahome.fr', 'télécharger YouTube privé'],
  },
  ruinedfooocus: {
    toolSlug: 'ruinedfooocus',
    publicOrigin: RUINEDFOOOCUS_PUBLIC_ORIGIN,
    siteName: 'RuinedFooocus IAHome',
    extraKeywords: ['ruinedfooocus.iahome.fr', 'génération image IA locale'],
  },
  'resas-system': {
    toolSlug: 'resas-system',
    publicOrigin: RESAS_SYSTEM_PUBLIC_ORIGIN,
    siteName: 'Resas System IAHome',
    extraKeywords: ['resas.iahome.fr', 'réservation matériel'],
  },
  'apprendre-autrement': {
    toolSlug: 'apprendre-autrement',
    publicOrigin: APPRENDRE_AUTREMENT_PUBLIC_ORIGIN,
    siteName: 'Apprendre Autrement IAHome',
    extraKeywords: ['apprendre-autrement.iahome.fr', 'pédagogie différenciée'],
  },
  reveil: {
    toolSlug: 'reveil',
    publicOrigin: REVEIL_PUBLIC_ORIGIN,
    siteName: 'Réveil Intelligent IAHome',
    extraKeywords: ['reveil.iahome.fr', 'réveil connecté'],
  },
  stablediffusion: {
    toolSlug: 'stablediffusion',
    publicOrigin: STABLEDIFFUSION_PUBLIC_ORIGIN,
    siteName: 'Stable Diffusion IAHome',
    extraKeywords: ['stablediffusion.iahome.fr', 'text to image IA'],
  },
  'detecteur-ia': {
    toolSlug: 'ai-detector',
    publicOrigin: DETECTEUR_IA_PUBLIC_ORIGIN,
    siteName: 'Détecteur IA IAHome',
    extraKeywords: ['detecteur-ia.iahome.fr', 'détection contenu IA'],
  },
  favoris: {
    toolSlug: 'favoris',
    publicOrigin: FAVORIS_PUBLIC_ORIGIN,
    siteName: 'Favoris IAHome',
    extraKeywords: ['favoris.iahome.fr', 'dashboard liens personnel'],
  },
  tts: {
    toolSlug: 'tts',
    publicOrigin: TTS_PUBLIC_ORIGIN,
    siteName: 'Synthèse vocale IAHome',
    extraKeywords: ['tts.iahome.fr', 'text to speech français'],
  },
  pdf: {
    toolSlug: 'pdf',
    publicOrigin: PDF_PUBLIC_ORIGIN,
    siteName: 'PDF+ IAHome',
    extraKeywords: ['pdf.iahome.fr', 'éditeur PDF en ligne'],
  },
  administration: {
    toolSlug: 'administration',
    publicOrigin: ADMINISTRATION_PUBLIC_ORIGIN,
    siteName: 'Administration IAHome',
    extraKeywords: ['administration.iahome.fr', 'services publics France'],
  },
  birefnet: {
    toolSlug: 'birefnet',
    publicOrigin: BIREFNET_PUBLIC_ORIGIN,
    siteName: 'BiRefNet IAHome',
    extraKeywords: ['birefnet.iahome.fr', 'supprimer fond image IA'],
  },
  florence2: {
    toolSlug: 'florence-2',
    publicOrigin: FLORENCE2_PUBLIC_ORIGIN,
    siteName: 'Florence-2 IAHome',
    extraKeywords: ['florence2.iahome.fr', 'vision language Microsoft'],
  },
  homeassistant: {
    toolSlug: 'home-assistant',
    publicOrigin: HOMEASSISTANT_PUBLIC_ORIGIN,
    siteName: 'Home Assistant IAHome',
    extraKeywords: ['homeassistant.iahome.fr', 'domotique open-source'],
  },
  qrcodes: {
    toolSlug: 'qrcodes',
    publicOrigin: QRCODES_PUBLIC_ORIGIN,
    siteName: 'QR Codes IAHome',
    extraKeywords: ['qrcodes.iahome.fr', 'qr code dynamique modifiable'],
  },
};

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
