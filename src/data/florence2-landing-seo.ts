import { FLORENCE2_APP_URL, FLORENCE2_CARD_URL, FLORENCE2_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('florence-2');

export const florence2LandingSeo = {
  slug: 'florence-2',
  productName: 'Florence-2',
  headline: cardSeo?.product.name ?? 'Vision et langage multimodal',
  description:
    cardSeo?.product.description ??
    'Analyse d’images avec Florence-2 sur florence2.iahome.fr via IAHome.',
  landingPath: FLORENCE2_PUBLIC_ORIGIN,
  cardPath: FLORENCE2_CARD_URL.replace('https://iahome.fr', ''),
  appPath: FLORENCE2_APP_URL.startsWith('http')
    ? FLORENCE2_APP_URL.replace('https://iahome.fr', '')
    : FLORENCE2_APP_URL,
  applicationCategory: cardSeo?.product.applicationCategory ?? 'MultimediaApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};