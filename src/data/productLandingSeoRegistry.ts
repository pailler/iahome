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
import { getProductLandingByKey } from '@/data/productLandingCatalog';
import { getSubdomainSeoManifest, SUBDOMAIN_LANDING_KEYS, type SubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { getToolSeoManifest } from '@/data/toolSeoManifest';
import type { AppSeoLandingInput } from '@/utils/appSeoLandingExample';
import { buildFallbackProductLandingSeo } from '@/utils/productLandingSeoFallback';

const LANDING_SEO_BY_KEY: Partial<Record<SubdomainLandingKey, AppSeoLandingInput>> = {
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
  const fallback = buildFallbackProductLandingSeo(key);
  const base = LANDING_SEO_BY_KEY[key] ?? fallback;
  if (!base) {
    throw new Error(`SEO landing introuvable pour ${key}`);
  }
  const manifest = getSubdomainSeoManifest(key);
  const entry = getProductLandingByKey(key);
  const toolSlug = entry?.slug === 'reveil' ? 'reveil-intelligent' : (entry?.slug ?? key);
  const tool = getToolSeoManifest(toolSlug);

  return {
    ...base,
    faqs: base.faqs.length > 0 ? base.faqs : (tool?.faqs ?? []),
    ogImage: manifest.ogImage,
  };
}

export { SUBDOMAIN_LANDING_KEYS };
