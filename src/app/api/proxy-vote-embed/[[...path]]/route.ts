import { NextRequest, NextResponse } from 'next/server';

import { buildVoteUpstreamUrl, rewriteVoteHtml, rewriteVotePayload } from '@/utils/voteProxy';

type RouteContext = { params: Promise<{ path?: string[] }> };

async function proxyVote(request: NextRequest, context: RouteContext) {
  const { path: pathSegments } = await context.params;
  const upstreamUrl = buildVoteUpstreamUrl(pathSegments ?? [], request.nextUrl.search);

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

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, init);
  } catch (error) {
    console.error('[proxy-vote] upstream error:', upstreamUrl, error);
    return NextResponse.json({ error: 'Vote indisponible' }, { status: 503 });
  }

  const contentType = upstream.headers.get('content-type') || '';
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });
  responseHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  responseHeaders.set('X-Proxy-By', 'IAHome-Vote-Proxy');

  if (contentType.includes('text/html')) {
    const html = await upstream.text();
    return new NextResponse(rewriteVoteHtml(html), {
      status: upstream.status,
      headers: { ...Object.fromEntries(responseHeaders.entries()), 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (
    contentType.includes('javascript') ||
    contentType.includes('json') ||
    contentType.includes('text/')
  ) {
    const text = await upstream.text();
    return new NextResponse(rewriteVotePayload(text), {
      status: upstream.status,
      headers: { ...Object.fromEntries(responseHeaders.entries()), 'Content-Type': contentType },
    });
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}

export function PUT(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}

export function HEAD(request: NextRequest, context: RouteContext) {
  return proxyVote(request, context);
}
