import { NextRequest, NextResponse } from 'next/server';

import {
  buildPsitransferUpstreamUrl,
  rewritePsitransferHtml,
  rewritePsitransferHtmlForPublicHost,
} from '@/utils/psitransferProxy';
import { isPsitransferPublicHost, resolveRequestHost } from '@/utils/productLandingHosts';

type RouteContext = { params: Promise<{ path?: string[] }> };

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);

async function proxyPsitransfer(request: NextRequest, context: RouteContext) {
  const { path: pathSegments } = await context.params;
  const segments = pathSegments ?? [];
  const upstreamUrl = buildPsitransferUpstreamUrl(segments, request.nextUrl.search);

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set('User-Agent', request.headers.get('user-agent') || 'IAHome-PsiTransfer-Proxy/1.0');

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: 'manual',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      init.body = await request.arrayBuffer();
    } else {
      init.body = await request.text();
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, init);
  } catch (error) {
    console.error('[proxy-psitransfer] upstream error:', upstreamUrl, error);
    return NextResponse.json({ error: 'PsiTransfer indisponible' }, { status: 503 });
  }

  const contentType = upstream.headers.get('content-type') || '';
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });
  responseHeaders.set('X-Proxy-By', 'IAHome-PsiTransfer-Proxy');
  responseHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');

  const location = responseHeaders.get('location');
  if (location) {
    const root = '/psitransfer/embed';
    if (location.startsWith('/')) {
      responseHeaders.set('location', location.startsWith(root)
        ? location
        : `${root}${location}`);
    } else {
      try {
        const upstreamLocation = new URL(location);
        responseHeaders.set(
          'location',
          `${root}${upstreamLocation.pathname}${upstreamLocation.search}`
        );
      } catch {
        // Conserver l’en-tête d’origine si ce n’est pas une URL valide.
      }
    }
  }

  if (contentType.includes('text/html')) {
    const html = await upstream.text();
    const status = upstream.status === 304 ? 200 : upstream.status;
    const publicHost = isPsitransferPublicHost(resolveRequestHost(request));
    const rewritten = publicHost
      ? rewritePsitransferHtmlForPublicHost(html)
      : rewritePsitransferHtml(html);
    return new NextResponse(rewritten, {
      status,
      headers: {
        ...Object.fromEntries(responseHeaders.entries()),
        'Content-Type': 'text/html; charset=utf-8',
        'content-encoding': 'identity',
      },
    });
  }

  const status = upstream.status === 304 ? 200 : upstream.status;
  return new NextResponse(upstream.body, {
    status,
    headers: {
      ...Object.fromEntries(responseHeaders.entries()),
      'content-encoding': 'identity',
    },
  });
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function HEAD(request: NextRequest, context: RouteContext) {
  return proxyPsitransfer(request, context);
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
