import { NextRequest, NextResponse } from 'next/server';
import { buildPdfUpstreamUrl, rewritePdfHtml } from '@/utils/pdfProxy';

type RouteContext = { params: Promise<{ path?: string[] }> };

async function proxyPdf(request: NextRequest, context: RouteContext) {
  const { path: pathSegments } = await context.params;
  const upstreamUrl = buildPdfUpstreamUrl(pathSegments ?? [], request.nextUrl.search);
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (![
      'connection',
      'host',
      'keep-alive',
      'proxy-authenticate',
      'proxy-authorization',
      'te',
      'trailer',
      'transfer-encoding',
      'upgrade',
    ].includes(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  try {
    const upstream = await fetch(upstreamUrl, init);
    const contentType = upstream.headers.get('content-type') || '';
    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });
    responseHeaders.delete('x-frame-options');
    responseHeaders.delete('content-security-policy');
    responseHeaders.set('X-Frame-Options', 'SAMEORIGIN');
    responseHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    responseHeaders.set('X-Proxy-By', 'IAHome-PDF-Proxy');

    if (contentType.includes('text/html')) {
      const html = await upstream.text();
      return new NextResponse(rewritePdfHtml(html), {
        status: upstream.status,
        headers: { ...Object.fromEntries(responseHeaders.entries()), 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    console.error('[proxy-pdf] upstream error:', upstreamUrl, error);
    return NextResponse.json({ error: 'PDF+ indisponible' }, { status: 503 });
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}

export function PUT(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}

export function HEAD(request: NextRequest, context: RouteContext) {
  return proxyPdf(request, context);
}
