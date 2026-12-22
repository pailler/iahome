import { getCardSeo } from '@/data/card-seo';
import { getProductLandingByKey, getProductLandingCardUrl, getProductLandingOrigin } from '@/data/productLandingCatalog';
import { getToolSeoManifest } from '@/data/toolSeoManifest';
import type { AppSeoLandingInput } from '@/utils/appSeoLandingExample';

export function buildFallbackProductLandingSeo(landingKey: string): AppSeoLandingInput | null {
  const entry = getProductLandingByKey(landingKey);
  if (!entry) return null;

  const tool = getToolSeoManifest(entry.slug === 'reveil' ? 'reveil-intelligent' : entry.slug);
  const card = getCardSeo(entry.slug);
  const productName = tool?.product.name ?? card?.product.name ?? entry.name;
  const description =
    tool?.description ??
    card?.product.description ??
    `${entry.name} sur IAHome, plateforme française hébergée en France.`;

  return {
    slug: entry.slug,
    productName,
    headline: tool?.title ?? productName,
    description,
    landingPath: getProductLandingOrigin(entry),
    cardPath: getProductLandingCardUrl(entry).replace('https://iahome.fr', ''),
    applicationCategory: tool?.product.applicationCategory ?? card?.product.applicationCategory,
    features: tool?.product.features ?? card?.product.features ?? [],
    faqs: tool?.faqs ?? card?.faqs ?? [],
    howToSteps: [],
  };
}
