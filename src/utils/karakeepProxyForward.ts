import { NextRequest, NextResponse } from 'next/server';

function applyMimeFromPath(
  outHeaders: Headers,
  karakeepSegments: string[]
): void {
  const pathLower = `/${karakeepSegments.join('/')}`.toLowerCase();
  if (pathLower.endsWith('.css')) {
    outHeaders.set('Content-Type', 'text/css; charset=utf-8');
  } else if (pathLower.endsWith('.js')) {
    outHeaders.set('Content-Type', 'application/javascript; charset=utf-8');
  } else if (pathLower.endsWith('.woff2')) {
    outHeaders.set('Content-Type', 'font/woff2');
  } else if (pathLower.endsWith('.woff')) {
    outHeaders.set('Content-Type', 'font/woff');
  } else if (pathLower.endsWith('.svg')) {
    outHeaders.set('Content-Type', 'image/svg+xml');
  } else if (pathLower.endsWith('.webmanifest')) {
    outHeaders.set('Content-Type', 'application/manifest+json');
  }
}

export async function proxyKarakeepRequest(
  request: NextRequest,
  karakeepSegments: string[]
): Promise<NextResponse> {
  const baseUrl = (
    process.env.FAVORIS_INTERNAL_URL || 'http://127.0.0.1:3004'
  ).replace(/\/$/, '');
  const upstreamUrl = new URL(request.url);
  const path = karakeepSegments
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const targetUrl = new URL(path ? `/${path}` : '/', baseUrl);
  const proxySearch = new URLSearchParams(upstreamUrl.search);
  proxySearch.delete('__favoris_proxy');
  targetUrl.search = proxySearch.toString();

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');
  // Réponse en clair côté Node (évite content-encoding incohérent après rewrite HTML)
  headers.delete('accept-encoding');

  const publicHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    'favoris.iahome.fr'
  )
    .split(',')[0]
    .trim()
    .replace(/:\d+$/, '');
  headers.set('x-forwarded-host', publicHost);
  headers.set('x-forwarded-proto', 'https');
  headers.set('origin', `https://${publicHost}`);

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
    redirect: 'manual',
  });

  const outHeaders = new Headers();
  const skipResponseHeader = new Set([
    'x-frame-options',
    'content-security-policy',
    'content-type',
    'content-encoding',
    'content-length',
    'transfer-encoding',
  ]);
  response.headers.forEach((value, key) => {
    if (skipResponseHeader.has(key.toLowerCase())) {
      return;
    }
    outHeaders.append(key, value);
  });
  outHeaders.set('X-Proxy-By', 'IAHome-Favoris-Proxy');
  outHeaders.set('X-Frame-Options', 'DENY');
  outHeaders.set('Content-Security-Policy', "frame-ancestors 'none'");
  applyMimeFromPath(outHeaders, karakeepSegments);

  const contentType =
    response.headers.get('content-type') || outHeaders.get('content-type') || '';

  if (contentType.includes('text/html')) {
    let html = await response.text();
    // Évite que Next traite les assets comme le bundle IAHome (MIME application/javascript)
    html = html.replace(/\/_next\//g, '/karakeep-assets/');
    outHeaders.set('Content-Type', 'text/html; charset=utf-8');
    return new NextResponse(html, {
      status: response.status,
      headers: outHeaders,
    });
  }

  const body = await response.arrayBuffer();
  if (!outHeaders.has('Content-Type') && contentType) {
    outHeaders.set('Content-Type', contentType);
  }
  return new NextResponse(body, {
    status: response.status,
    headers: outHeaders,
  });
}