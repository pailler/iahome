import { BIREFNET_APP_URL, BIREFNET_CARD_URL, BIREFNET_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('birefnet');

export const birefnetLandingSeo = {
  slug: 'birefnet',
  productName: 'BiRefNet',
  headline: cardSeo?.product.name ?? 'Suppression de fond image IA',
  description:
    cardSeo?.product.description ??
    'Détourage et fond transparent avec BiRefNet sur birefnet.iahome.fr.',
  landingPath: BIREFNET_PUBLIC_ORIGIN,
  cardPath: BIREFNET_CARD_URL.replace('https://iahome.fr', ''),
  appPath: BIREFNET_APP_URL.startsWith('http')
    ? BIREFNET_APP_URL.replace('https://iahome.fr', '')
    : BIREFNET_APP_URL,
  applicationCategory: cardSeo?.product.applicationCategory ?? 'MultimediaApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};