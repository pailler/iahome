import { getProductLandingByKey, getProductLandingOrigin } from '@/data/productLandingCatalog';
import { isSubdomainLandingKey } from '@/data/subdomainSeoManifest';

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

  const origin = getProductLandingOrigin(entry);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `Host: ${origin}`,
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
