import { getProductLandingByKey, getProductLandingOrigin } from '@/data/productLandingCatalog';
import { isSubdomainLandingKey } from '@/data/subdomainSeoManifest';
import { buildSitemapXml } from '@/utils/productSitemap';

type RouteContext = { params: Promise<{ key: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { key } = await context.params;
  if (!isSubdomainLandingKey(key)) {
    return new Response('Not found', { status: 404 });
  }

  const entry = getProductLandingByKey(key);
  if (!entry) {
    return new Response('Not found', { status: 404 });
  }

  const xml = buildSitemapXml([
    {
      loc: `${getProductLandingOrigin(entry)}/`,
      lastmod: new Date().toISOString(),
      changefreq: 'weekly',
      priority: 1,
    },
  ]);

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
