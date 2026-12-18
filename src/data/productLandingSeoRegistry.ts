import { administrationLandingSeo } from '@/data/administration-landing-seo';
import { apprendreAutrementLandingSeo } from '@/data/apprendre-autrement-landing-seo';
import { birefnetLandingSeo } from '@/data/birefnet-landing-seo';
import { codeLearningLandingSeo } from '@/data/code-learning-landing-seo';
import { detecteurIaLandingSeo } from '@/data/detecteur-ia-landing-seo';
import { favorisLandingSeo } from '@/data/favoris-landing-seo';
import { florence2LandingSeo } from '@/data/florence2-landing-seo';
import { homeassistantLandingSeo } from '@/data/homeassistant-landing-seo';
import { metubeLandingSeo } from '@/data/metube-landing-seo';
import { qrcodesLandingSeo } from '@/data/qrcodes-landing-seo';
import { pdfLandingSeo } from '@/data/pdf-landing-seo';
import { photoboothLandingSeo } from '@/data/photobooth-landing-seo';
import { psitransferLandingSeo } from '@/data/psitransfer-landing-seo';
import { resasSystemLandingSeo } from '@/data/resas-system-landing-seo';
import { reveilLandingSeo } from '@/data/reveil-landing-seo';
import { ruinedFooocusLandingSeo } from '@/data/ruinedfooocus-landing-seo';
import { stableDiffusionLandingSeo } from '@/data/stablediffusion-landing-seo';
import { ttsLandingSeo } from '@/data/tts-landing-seo';
import { getSubdomainSeoManifest, SUBDOMAIN_LANDING_KEYS, type SubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { getToolSeoManifest } from '@/data/toolSeoManifest';
import type { AppSeoLandingInput } from '@/utils/appSeoLandingExample';

const SUBDOMAIN_TOOL_SLUG: Record<SubdomainLandingKey, string> = {
  photobooth: 'photobooth',
  'code-learning': 'code-learning',
  psitransfer: 'psitransfer',
  metube: 'metube',
  ruinedfooocus: 'ruinedfooocus',
  'resas-system': 'resas-system',
  'apprendre-autrement': 'apprendre-autrement',
  reveil: 'reveil',
  stablediffusion: 'stablediffusion',
  'detecteur-ia': 'ai-detector',
  favoris: 'favoris',
  tts: 'tts',
  pdf: 'pdf',
  administration: 'administration',
  birefnet: 'birefnet',
  florence2: 'florence-2',
  homeassistant: 'home-assistant',
  qrcodes: 'qrcodes',
};

const LANDING_SEO_BY_KEY: Record<SubdomainLandingKey, AppSeoLandingInput> = {
  photobooth: photoboothLandingSeo,
  'code-learning': codeLearningLandingSeo,
  psitransfer: psitransferLandingSeo,
  metube: metubeLandingSeo,
  ruinedfooocus: ruinedFooocusLandingSeo,
  'resas-system': resasSystemLandingSeo,
  'apprendre-autrement': apprendreAutrementLandingSeo,
  reveil: reveilLandingSeo,
  stablediffusion: stableDiffusionLandingSeo,
  'detecteur-ia': detecteurIaLandingSeo,
  favoris: favorisLandingSeo,
  tts: ttsLandingSeo,
  pdf: pdfLandingSeo,
  administration: administrationLandingSeo,
  birefnet: birefnetLandingSeo,
  florence2: florence2LandingSeo,
  homeassistant: homeassistantLandingSeo,
  qrcodes: qrcodesLandingSeo,
};

/** Données SEO landing enrichies (FAQ, image OG) pour un sous-domaine *.iahome.fr. */
export function getProductLandingSeo(key: SubdomainLandingKey): AppSeoLandingInput {
  const base = LANDING_SEO_BY_KEY[key];
  const manifest = getSubdomainSeoManifest(key);
  const tool = getToolSeoManifest(SUBDOMAIN_TOOL_SLUG[key]);

  return {
    ...base,
    faqs: base.faqs.length > 0 ? base.faqs : (tool?.faqs ?? []),
    ogImage: manifest.ogImage,
  };
}

export { SUBDOMAIN_LANDING_KEYS };
