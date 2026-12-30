import { NextRequest, NextResponse } from 'next/server';
import {
  getProductLandingByHost,
  resolveProductLandingBackend,
  type ProductLandingCatalogEntry,
} from '@/data/productLandingCatalog';
import { isProductLandingNextAssetPath } from '@/utils/siteChrome';

const DEDICATED_LANDING_HOSTS = new Set([
  'code-learning.iahome.fr',
  'www.code-learning.iahome.fr',
  'detecteur-ia.iahome.fr',
  'www.detecteur-ia.iahome.fr',
  'psitransfer.iahome.fr',
  'www.psitransfer.iahome.fr',
  'favoris.iahome.fr',
  'www.favoris.iahome.fr',
  'pdf.iahome.fr',
  'www.pdf.iahome.fr',
  'metube.iahome.fr',
  'www.metube.iahome.fr',
  'administration.iahome.fr',
  'www.administration.iahome.fr',
  'qrcodes.iahome.fr',
  'www.qrcodes.iahome.fr',
  'ruinedfooocus.iahome.fr',
  'www.ruinedfooocus.iahome.fr',
  'stablediffusion.iahome.fr',
  'www.stablediffusion.iahome.fr',
  'resas.iahome.fr',
  'www.resas.iahome.fr',
  'apprendre-autrement.iahome.fr',
  'www.apprendre-autrement.iahome.fr',
  'reveil.iahome.fr',
  'www.reveil.iahome.fr',
  'photobooth.iahome.fr',
  'www.photobooth.iahome.fr',
  'cv.iahome.fr',
  'www.cv.iahome.fr',
  'tts.iahome.fr',
  'www.tts.iahome.fr',
  'photomaker.iahome.fr',
  'www.photomaker.iahome.fr',
  'birefnet.iahome.fr',
  'www.birefnet.iahome.fr',
  'florence2.iahome.fr',
  'www.florence2.iahome.fr',
  'animaginexl.iahome.fr',
  'www.animaginexl.iahome.fr',
]);

function isPublicBackendPath(entry: ProductLandingCatalogEntry, pathname: string): boolean {
  return (entry.publicPathPrefixes ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

/** Assets Gradio / SPA servis par le backend après ouverture via ?token= sur /. */
function isProxiedBackendAssetPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return (
    lower.startsWith('/assets/') ||
    lower.startsWith('/media/') ||
    lower.startsWith('/example-assets/') ||
    lower.startsWith('/static/') ||
    lower.startsWith('/file=') ||
    lower.startsWith('/file/') ||
    lower.startsWith('/queue/') ||
    lower.startsWith('/gradio_api/') ||
    lower.startsWith('/uploadprogress') ||
    lower.startsWith('/app/') ||
    lower === '/theme.css' ||
    lower.startsWith('/theme.css?') ||
    lower === '/custom.css' ||
    lower.startsWith('/custom.css?') ||
    /\.(js|mjs|css|map|woff2?|ttf|otf|svg|png|jpe?g|gif|webp|ico|wasm)(\?|$)/.test(lower)
  );
}

function rewriteLanding(request: NextRequest, landingKey: string): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `/product-landing/${landingKey}`;
  return NextResponse.rewrite(url);
}

function rewriteBackend(request: NextRequest, landingKey: string, pathname: string): NextResponse {
  const url = request.nextUrl.clone();
  const subPath = pathname === '/' ? '' : pathname.replace(/^\//, '');
  url.pathname = subPath
    ? `/api/proxy-landing-backend/${landingKey}/${subPath}`
    : `/api/proxy-landing-backend/${landingKey}`;
  return NextResponse.rewrite(url);
}

/** Landings catalogue hors handlers dédiés déjà en place. */
export function handleCatalogProductLanding(
  request: NextRequest,
  host: string,
  pathname: string
): NextResponse | null {
  if (DEDICATED_LANDING_HOSTS.has(host)) return null;

  const entry = getProductLandingByHost(host);
  if (!entry) return null;

  if (isProductLandingNextAssetPath(pathname)) return null;

  if (pathname === '/sitemap.xml') {
    const url = request.nextUrl.clone();
    url.pathname = `/api/product-sitemaps/${entry.landingKey}`;
    return NextResponse.rewrite(url);
  }
  if (pathname === '/robots.txt') {
    const url = request.nextUrl.clone();
    url.pathname = `/api/product-robots/${entry.landingKey}`;
    return NextResponse.rewrite(url);
  }

  const token = request.nextUrl.searchParams.get('token');
  const hasGate = Boolean(request.cookies.get('iahome_gate')?.value);
  const isAuthed = Boolean(token || hasGate);
  const hasBackend = Boolean(resolveProductLandingBackend(entry));
  const isRoot = pathname === '/' || pathname === '';
  const isPublicPath = isPublicBackendPath(entry, pathname);

  if (entry.landingKey === 'cv-generator') {
    if (isRoot && !token) {
      return rewriteLanding(request, entry.landingKey);
    }
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/proxy-cv-generator/${subPath}` : '/api/proxy-cv-generator';
    return NextResponse.rewrite(url);
  }

  if (entry.landingKey === 'homeassistant') {
    if (isRoot && !token) {
      return rewriteLanding(request, entry.landingKey);
    }
    return null;
  }

  if (entry.landingKey === 'vote') {
    if (isRoot && !token && !request.nextUrl.searchParams.get('slug') && !request.nextUrl.searchParams.get('pin')) {
      return rewriteLanding(request, entry.landingKey);
    }
    return rewriteBackend(request, entry.landingKey, pathname);
  }

  if (isRoot && !isAuthed) {
    return rewriteLanding(request, entry.landingKey);
  }

  if (hasBackend && (isAuthed || isPublicPath || !isRoot)) {
    if (!isAuthed && !isPublicPath) {
      if (isProxiedBackendAssetPath(pathname)) {
        return rewriteBackend(request, entry.landingKey, pathname);
      }
      return rewriteLanding(request, entry.landingKey);
    }
    return rewriteBackend(request, entry.landingKey, pathname);
  }

  if (!isRoot && !hasBackend) {
    return rewriteLanding(request, entry.landingKey);
  }

  return null;
}
