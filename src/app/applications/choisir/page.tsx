import type { Metadata } from 'next';
import Link from 'next/link';
import ApplisCatalogHub from '@/components/marketing/ApplisCatalogHub';
import { buildPageSeo } from '@/utils/pageMetadata';
import { APPLIS_CATALOGUE_PATH } from '@/utils/siteNavigation';

export const metadata: Metadata = buildPageSeo({
  path: '/applis/choisir',
  title: 'Choisir vos applis — IA générative ou outils essentiels',
  description:
    'Applis IA génératives (GPU) ou outils essentiels (PDF, QR, photobooth…) : parcourez le catalogue IAHome en français, RGPD, sans installation.',
  keywords: ['catalogue IAHome', 'applis IA', 'outils essentiels', 'choisir application'],
});

export default function ApplisChoisirPage() {
  return (
    <div className="min-h-screen bg-blue-50 font-sans">
      <section className="bg-gradient-to-br from-yellow-100 via-green-50 to-green-200 py-14 sm:py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-sm font-semibold text-green-800 mb-2">IAHome · Plateforme française</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
            Quelles applis souhaitez-vous découvrir ?
          </h1>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto">
            Même compte, mêmes crédits : choisissez l&apos;univers qui correspond à votre besoin du moment.
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-4xl mx-auto px-6">
          <ApplisCatalogHub variant="landing" />
          <div className="mt-12 text-center">
            <Link
              href={APPLIS_CATALOGUE_PATH}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-emerald-700 text-white px-8 py-3.5 text-base font-semibold shadow-md hover:from-blue-800 hover:to-emerald-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              Voir toutes les applications IAHome
            </Link>
            <p className="mt-3 text-sm text-gray-600 max-w-md mx-auto">
              Applis IA génératives et outils essentiels réunis sur une seule page, avec recherche.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
