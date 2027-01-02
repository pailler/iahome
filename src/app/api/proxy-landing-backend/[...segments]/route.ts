import { NextRequest, NextResponse } from 'next/server';
import {
  getProductLandingByKey,
  resolveProductLandingBackend,
} from '@/data/productLandingCatalog';
import { sanitizeGradioProxiedCss } from '@/utils/gradioProxiedCssSanitize';

type RouteContext = { params: Promise<{ segments: string[] }> };

const GRADIO_LANDING_CSP =
  "default-src 'self' blob: data:; connect-src 'self' https: wss: blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https: data:; img-src 'self' data: blob: https:; font-src 'self' data: https:; worker-src 'self' blob:; media-src 'self' blob: data: https:; frame-ancestors 'self' https://iahome.fr https://*.iahome.fr;";

const GRADIO_LANDING_KEYS = new Set([
  'photo-vivante',
  'musetalk',
  'photomaker',
  'animaginexl',
  'birefnet',
  'florence2',
  'whisper',
  'comfyui',
]);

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

async function proxyLandingBackend(request: NextRequest, context: RouteContext) {
  const { segments } = await context.params;
  const [app, ...pathSegments] = segments ?? [];
  if (!app) {
    return NextResponse.json({ error: 'Application non spécifiée' }, { status: 400 });
  }

  const entry = getProductLandingByKey(app);
  const backend = entry ? resolveProductLandingBackend(entry) : null;

  if (!entry || !backend) {
    return NextResponse.json({ error: 'Backend landing introuvable' }, { status: 404 });
  }

  const subPath = pathSegments.filter(Boolean).join('/');
  const search = request.nextUrl.search || '';
  const upstreamUrl = `${backend}/${subPath}${search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set('x-forwarded-host', entry.host);
  headers.set('x-forwarded-proto', 'https');
  headers.set('x-iahome-landing-proxy', entry.landingKey);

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
    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });
    responseHeaders.set('X-Proxy-By', 'IAHome-Landing-Backend');
    if (GRADIO_LANDING_KEYS.has(entry.landingKey)) {
      responseHeaders.set('Content-Security-Policy', GRADIO_LANDING_CSP);
      responseHeaders.set('Access-Control-Allow-Origin', '*');
    }

    const contentType = upstream.headers.get('content-type') || '';
    const secureOrigin = `https://${entry.host}`;
    const insecureOrigin = `http://${entry.host}`;
    // Uniquement HTML : réécrire les bundles .js peut casser l’hydratation Gradio (écran blanc).
    const shouldUpgradeHttpOrigin =
      GRADIO_LANDING_KEYS.has(entry.landingKey) && contentType.includes('text/html');
    if (shouldUpgradeHttpOrigin) {
      let body = await upstream.text();
      if (body.includes(insecureOrigin)) {
        body = body.replaceAll(insecureOrigin, secureOrigin);
      }
      responseHeaders.delete('content-length');
      return new NextResponse(body, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    const shouldFixGradioCss =
      GRADIO_LANDING_KEYS.has(entry.landingKey) && contentType.includes('text/css');
    if (shouldFixGradioCss) {
      let body = await upstream.text();
      body = sanitizeGradioProxiedCss(body);
      responseHeaders.delete('content-length');
      return new NextResponse(body, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('[proxy-landing-backend]', entry.landingKey, upstreamUrl, error);
    return NextResponse.json({ error: `${entry.name} indisponible` }, { status: 503 });
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function POST(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function PUT(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function PATCH(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function DELETE(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function HEAD(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}
export function OPTIONS(request: NextRequest, context: RouteContext) {
  return proxyLandingBackend(request, context);
}