import { HOMEASSISTANT_APP_URL, HOMEASSISTANT_CARD_URL, HOMEASSISTANT_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('home-assistant');

export const homeassistantLandingSeo = {
  slug: 'homeassistant',
  productName: 'Home Assistant',
  headline: cardSeo?.product.name ?? 'Home Assistant',
  description: cardSeo?.product.description ?? 'Domotique open-source pour votre habitat.',
  landingPath: HOMEASSISTANT_PUBLIC_ORIGIN,
  cardPath: HOMEASSISTANT_CARD_URL.replace('https://iahome.fr', ''),
  appPath: HOMEASSISTANT_APP_URL.replace('https://iahome.fr', ''),
  applicationCategory: cardSeo?.product.applicationCategory ?? 'HomeAutomationApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};
