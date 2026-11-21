import { PDF_APP_URL, PDF_CARD_URL, PDF_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';
import { getCardSeo } from '@/data/card-seo';

const cardSeo = getCardSeo('pdf');

export const pdfLandingSeo = {
  slug: 'pdf',
  productName: 'PDF+',
  headline: cardSeo?.product.name ?? 'Transformez et éditez vos PDF en ligne',
  description:
    cardSeo?.product.description ??
    'Stirling PDF via IAHome : fusion, compression, signature et outils PDF sur pdf.iahome.fr.',
  landingPath: PDF_PUBLIC_ORIGIN,
  cardPath: PDF_CARD_URL.replace('https://iahome.fr', ''),
  appPath: PDF_APP_URL.replace('https://iahome.fr', ''),
  applicationCategory: cardSeo?.product.applicationCategory ?? 'BusinessApplication',
  features: cardSeo?.product.features ?? [],
  faqs: cardSeo?.faqs ?? [],
  howToSteps: [],
};