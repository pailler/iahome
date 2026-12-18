import { QRCODES_APP_URL, QRCODES_CARD_URL, QRCODES_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('qrcodes');

export const qrcodesLandingSeo = {
  slug: 'qrcodes',
  productName: 'QR Codes Dynamiques',
  headline: cardSeo?.product.name ?? 'QR Codes Dynamiques',
  description: cardSeo?.product.description ?? 'QR codes dynamiques modifiables avec analytics.',
  landingPath: QRCODES_PUBLIC_ORIGIN,
  cardPath: QRCODES_CARD_URL.replace('https://iahome.fr', ''),
  appPath: QRCODES_APP_URL.replace('https://iahome.fr', ''),
  applicationCategory: cardSeo?.product.applicationCategory ?? 'UtilitiesApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};
