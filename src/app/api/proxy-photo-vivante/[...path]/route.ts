import { NextRequest, NextResponse } from 'next/server';

const UPSTREAM =
  process.env.PHOTO_VIVANTE_URL ||
  `http://host.docker.internal:${process.env.PHOTO_VIVANTE_PORT || '7887'}`;

function buildUpstreamUrl(pathSegments: string[], request: NextRequest): string {
  const path = pathSegments.join('/');
  const { searchParams } = new URL(request.url);
  const queryString = searchParams.toString();
  const base = UPSTREAM.replace(/\/$/, '');
  const finalPath = path ? `/${path}` : '';
  return `${base}${finalPath}${queryString ? `?${queryString}` : ''}`;
}

function copyRequestHeaders(request: NextRequest, upstreamUrl: string): Headers {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (['host', 'content-length'].includes(lower)) return;
    headers.set(key, value);
  });
  headers.set('User-Agent', request.headers.get('User-Agent') || 'IAHome-PhotoVivante-Proxy/1.0');
  headers.set('X-Forwarded-Host', 'photo-vivante.iahome.fr');
  headers.set('X-Forwarded-Proto', 'https');
  headers.set('Referer', upstreamUrl);
  return headers;
}

async function forward(request: NextRequest, pathSegments: string[]) {
  try {
    const targetUrl = buildUpstreamUrl(pathSegments, request);
    const method = request.method.toUpperCase();
    const upstreamHeaders = copyRequestHeaders(request, targetUrl);

    const init: RequestInit & { duplex?: 'half' } = {
      method,
      headers: upstreamHeaders,
      redirect: 'manual',
    };

    if (!['GET', 'HEAD'].includes(method)) {
      const contentType = request.headers.get('content-type') || '';
      try {
        if (contentType.includes('multipart/form-data')) {
          init.body = Buffer.from(await request.arrayBuffer());
        } else {
          const text = await request.text();
          if (text) init.body = text;
        }
      } catch {
        init.body = request.body as BodyInit;
        init.duplex = 'half';
      }
    }

    const response = await fetch(targetUrl, init);
    const proxiedBody = response.body ?? (await response.arrayBuffer());

    const outHeaders = new Headers();
    for (const h of ['content-type', 'content-length', 'set-cookie', 'cache-control', 'etag']) {
      const v = response.headers.get(h);
      if (v) outHeaders.set(h, v);
    }
    outHeaders.set('Access-Control-Allow-Origin', '*');
    outHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    outHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    outHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    outHeaders.set('X-Proxy-By', 'IAHome-PhotoVivante-Proxy');
    // Gradio a besoin de SSE/wasm/blobs ; le CSP global Next casse l’init client (écran blanc).
    outHeaders.set(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' https: wss: blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; worker-src 'self' blob:; frame-ancestors 'self' https://iahome.fr https://*.iahome.fr;"
    );

    return new NextResponse(proxiedBody as BodyInit, {
      status: response.status,
      headers: outHeaders,
    });
  } catch (error) {
    console.error('Photo Vivante proxy error:', error);
    return NextResponse.json({ error: 'Photo Vivante indisponible' }, { status: 503 });
  }
}

type RouteCtx = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return forward(request, path || []);
}

export async function POST(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return forward(request, path || []);
}

export async function PUT(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return forward(request, path || []);
}

export async function PATCH(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return forward(request, path || []);
}

export async function DELETE(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return forward(request, path || []);
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}