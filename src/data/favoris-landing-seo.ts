import {
  FAVORIS_APP_URL,
  FAVORIS_CARD_URL,
  FAVORIS_PUBLIC_ORIGIN,
} from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('favoris');

export const favorisLandingSeo = {
  slug: 'favoris',
  productName: 'Gestion de favoris',
  headline: 'Votre dashboard personnel de liens',
  description:
    cardSeo?.product.description ??
    'Organisez vos liens favoris par catégories avec un assistant IA. Dashboard synchronisé avec votre compte IAHome sur favoris.iahome.fr.',
  landingPath: FAVORIS_PUBLIC_ORIGIN,
  cardPath: FAVORIS_CARD_URL.replace('https://iahome.fr', ''),
  appPath: FAVORIS_APP_URL.replace('https://favoris.iahome.fr', ''),
  applicationCategory: cardSeo?.product.applicationCategory ?? 'BusinessApplication',
  features: cardSeo?.product.features ?? [
    'Catégories personnalisées',
    'Assistant IA en langage naturel',
    'Synchronisation par compte',
    'Recherche rapide',
    'Tableau de bord privé',
  ],
  faqs: cardSeo?.faqs ?? [
    {
      question: 'Qu\'est-ce que Favoris ?',
      answer:
        'Un dashboard personnel pour regrouper vos liens utiles par catégories, géré par un assistant IA.',
    },
    {
      question: 'Mes favoris sont-ils privés ?',
      answer: 'Oui. Chaque compte IAHome possède son propre dashboard synchronisé.',
    },
    {
      question: 'Comment ajouter des liens ?',
      answer: 'Via l\'assistant IA en langage naturel : « Ajoute Notion dans Télétravail ».',
    },
    {
      question: 'Où accéder à l\'application ?',
      answer: 'Sur favoris.iahome.fr/dashboard après activation depuis IAHome.',
    },
  ],
  howToSteps: [
    {
      name: 'Créer un compte IAHome',
      text: 'Inscrivez-vous sur IAHome pour accéder au dashboard Favoris.',
    },
    {
      name: 'Activer le module',
      text: 'Depuis la fiche produit, lancez Favoris avec vos crédits IAHome.',
    },
    {
      name: 'Organiser vos liens',
      text: 'Créez des catégories et ajoutez vos liens via l\'assistant IA ou l\'interface.',
    },
  ],
};
