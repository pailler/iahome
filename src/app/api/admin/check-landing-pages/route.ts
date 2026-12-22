import { NextResponse } from 'next/server';
import cardAccessManifest from '@/data/card-access-manifest.json';
import {
  getProductLandingBySlug,
  getProductLandingOrigin,
} from '@/data/productLandingCatalog';

export const dynamic = 'force-dynamic';

type LandingCheckResult = {
  slug: string;
  name: string;
  url: string;
  isValid: boolean;
  statusCode: number;
  responseTime: number;
  isCloudflareError: boolean;
  errorKind?: 'reseau' | 'synthese';
  errorMessage?: string;
};

function looksLikeLandingHtml(html: string, name: string): boolean {
  const lower = html.toLowerCase();
  if (!lower.includes('<html')) return false;
  if (lower.includes('direct_access_denied')) return false;
  const hasBrand = lower.includes('iahome') || lower.includes('ia home');
  const hasHeading = /<h1[\s>]/i.test(html);
  const mentionsApp = lower.includes(name.toLowerCase()) || hasHeading;
  return hasBrand && hasHeading && mentionsApp;
}

export async function GET() {
  const landings = cardAccessManifest.entries
    .filter((entry) => entry.hasCardPage)
    .map((entry) => {
      const catalog = getProductLandingBySlug(entry.slug);
      return {
        slug: entry.slug,
        name: catalog?.name || entry.slug,
        url: catalog ? getProductLandingOrigin(catalog) : `https://iahome.fr/card/${entry.slug}`,
      };
    });

  const results = await Promise.all(
    landings.map(async (landing): Promise<LandingCheckResult> => {
      const startedAt = Date.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(landing.url, {
          method: 'GET',
          cache: 'no-store',
          redirect: 'follow',
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const statusCode = response.status;
        const html = await response.text();
        const httpOk = statusCode >= 200 && statusCode < 400;
        const contentOk = httpOk && looksLikeLandingHtml(html, landing.name);
        const isCloudflareError =
          statusCode === 403 || statusCode === 502 || statusCode === 503 || statusCode >= 520;

        if (!httpOk) {
          return {
            ...landing,
            isValid: false,
            statusCode,
            responseTime: Date.now() - startedAt,
            isCloudflareError,
            errorKind: 'reseau',
            errorMessage: `Erreur réseau HTTP ${statusCode}`,
          };
        }

        if (!contentOk) {
          return {
            ...landing,
            isValid: false,
            statusCode,
            responseTime: Date.now() - startedAt,
            isCloudflareError,
            errorKind: 'synthese',
            errorMessage: 'Erreur synthèse : la page ne correspond pas à une landing IAHome',
          };
        }

        return {
          ...landing,
          isValid: true,
          statusCode,
          responseTime: Date.now() - startedAt,
          isCloudflareError: false,
        };
      } catch (error) {
        return {
          ...landing,
          isValid: false,
          statusCode: 0,
          errorKind: 'reseau',
          errorMessage: error instanceof Error ? error.message : 'Erreur réseau',
          responseTime: Date.now() - startedAt,
          isCloudflareError: false,
        };
      }
    })
  );

  const okCount = results.filter((item) => item.isValid).length;
  return NextResponse.json({
    okCount,
    failCount: results.length - okCount,
    results,
  });
}
