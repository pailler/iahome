import { NextRequest, NextResponse } from 'next/server';

function isFavorisPublicHost(request: NextRequest): boolean {
  const host = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    .toLowerCase()
    .replace(/\.$/, '');
  return (
    host === 'favoris.iahome.fr' ||
    host === 'www.favoris.iahome.fr' ||
    host.startsWith('favoris.iahome.fr:')
  );
}

async function forward(
  request: NextRequest,
  pathSegments: string[]
) {
  const baseUrl = (
    process.env.FAVORIS_INTERNAL_URL || 'http://127.0.0.1:3004'
  ).replace(/\/$/, '');
  const upstreamUrl = new URL(request.url);
  const path = pathSegments
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const targetUrl = new URL(path ? `/${path}` : '/', baseUrl);
  const proxySearch = new URLSearchParams(upstreamUrl.search);
  proxySearch.delete('__favoris_proxy');
  targetUrl.search = proxySearch.toString();

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method)
      ? undefined
      : await request.arrayBuffer(),
    redirect: 'manual',
  });

  const outHeaders = new Headers();
  response.headers.forEach((value, key) => {
    if (!['x-frame-options', 'content-security-policy'].includes(key.toLowerCase())) {
      outHeaders.append(key, value);
    }
  });
  outHeaders.set('X-Proxy-By', 'IAHome-Favoris-Proxy');

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    const html = await response.text();
    const rewritten = isFavorisPublicHost(request)
      ? html
      : html.replace(/\/_next\//g, '/favoris/embed/_next/');
    outHeaders.set('Content-Type', 'text/html; charset=utf-8');
    outHeaders.set('X-Frame-Options', 'SAMEORIGIN');
    outHeaders.set(
      'Content-Security-Policy',
      "default-src 'self' https://iahome.fr https://*.iahome.fr; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https://iahome.fr https://*.iahome.fr; frame-ancestors 'self' https://iahome.fr;"
    );
    return new NextResponse(rewritten, {
      status: response.status,
      headers: outHeaders,
    });
  }

  return new NextResponse(response.body, {
    status: response.status,
    headers: outHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
