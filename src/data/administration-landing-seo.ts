import {
  ADMINISTRATION_APP_URL,
  ADMINISTRATION_CARD_URL,
  ADMINISTRATION_PUBLIC_ORIGIN,
} from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('administration');

export const administrationLandingSeo = {
  slug: 'administration',
  productName: 'Services Administration',
  headline: cardSeo?.product.name ?? 'Démarches et services publics',
  description:
    cardSeo?.product.description ??
    'Accès simplifié aux démarches et sites utiles de l’administration française.',
  landingPath: ADMINISTRATION_PUBLIC_ORIGIN,
  cardPath: ADMINISTRATION_CARD_URL.replace('https://iahome.fr', ''),
  appPath: ADMINISTRATION_APP_URL.startsWith('http')
    ? ADMINISTRATION_APP_URL.replace('https://iahome.fr', '')
    : ADMINISTRATION_APP_URL,
  applicationCategory: cardSeo?.product.applicationCategory ?? 'GovernmentApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};