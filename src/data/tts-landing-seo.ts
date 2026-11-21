import { TTS_APP_URL, TTS_CARD_URL, TTS_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('tts');

export const ttsLandingSeo = {
  slug: 'tts',
  productName: 'Synthèse vocale',
  headline: cardSeo?.product.name ?? 'Texte en parole naturelle',
  description:
    cardSeo?.product.description ??
    'Synthèse vocale française sur tts.iahome.fr, intégrée à votre compte IAHome.',
  landingPath: TTS_PUBLIC_ORIGIN,
  cardPath: TTS_CARD_URL.replace('https://iahome.fr', ''),
  appPath: TTS_APP_URL.startsWith('http') ? TTS_APP_URL.replace('https://iahome.fr', '') : TTS_APP_URL,
  applicationCategory: cardSeo?.product.applicationCategory ?? 'MultimediaApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};