import type { Metadata } from 'next';
import { getProductLandingSeo } from '@/data/productLandingSeoRegistry';
import { getSubdomainSeoManifest, type SubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { getAppSeoLandingJsonLd } from '@/utils/appSeoLandingExample';

type SubdomainPageSeoInput = {
  canonicalOrigin: string;
  title: string;
  description: string;
  keywords: string[];
  ogImage: string;
  siteName: string;
};

/** Métadonnées Next.js pour une landing sur sous-domaine (canonical = origin publique). */
function buildSubdomainPageSeo({
  canonicalOrigin,
  title,
  description,
  keywords,
  ogImage,
  siteName,
}: SubdomainPageSeoInput): Metadata {
  const fullTitle = title.includes('|') ? title.trim() : `${title.trim()} | ${siteName}`;

  return {
    title: fullTitle,
    description,
    keywords: [...keywords],
    applicationName: siteName,
    authors: [{ name: 'IAHome', url: 'https://iahome.fr' }],
    creator: 'IAHome',
    publisher: 'IAHome',
    alternates: { canonical: canonicalOrigin },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalOrigin,
      siteName,
      locale: 'fr_FR',
      type: 'website',
      images: [{ url: ogImage, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@iahome_fr',
      creator: '@iahome_fr',
      title: fullTitle,
      description,
      images: [ogImage],
    },
    other: {
      'geo.region': 'FR',
      'geo.placename': 'France',
      'content-language': 'fr',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export function buildProductLandingMetadata(key: SubdomainLandingKey): Metadata {
  const landing = getProductLandingSeo(key);
  const manifest = getSubdomainSeoManifest(key);

  return buildSubdomainPageSeo({
    canonicalOrigin: manifest.publicOrigin,
    title: landing.headline,
    description: landing.description,
    keywords: manifest.keywords,
    ogImage: manifest.ogImage,
    siteName: manifest.siteName,
  });
}

export function getProductLandingJsonLd(key: SubdomainLandingKey) {
  return getAppSeoLandingJsonLd(getProductLandingSeo(key));
}
