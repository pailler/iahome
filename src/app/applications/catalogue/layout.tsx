import type { Metadata } from 'next';
import { buildPageSeo } from '@/utils/pageMetadata';

export const metadata: Metadata = buildPageSeo({
  path: '/applis/catalogue',
  title: 'Toutes les applications IAHome — catalogue complet',
  description:
    'Catalogue complet IAHome : applis IA génératives (GPU) et outils essentiels (PDF, QR, photobooth…) sur une seule page, en français, sans installation.',
  keywords: [
    'catalogue IAHome',
    'toutes les applications',
    'applis IA',
    'outils essentiels',
    'plateforme IA française',
  ],
});

export default function ApplisCatalogueLayout({ children }: { children: React.ReactNode }) {
  return children;
}