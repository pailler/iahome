import { NextRequest, NextResponse } from 'next/server';
import { CACHE_BUST_QUERY_KEYS } from '@/utils/cacheBustQueryParams';
import {
  CODE_LEARNING_LANDING_URL,
  isCodeLearningPublicHost,
  isCvGeneratorPublicHost,
  isFavorisPublicHost,
  isIahomeMainHost,
  isAdministrationPublicHost,
  isMetubePublicHost,
  isPdfPublicHost,
  isPhotoboothPublicHost,
  isPsitransferPublicHost,
  isApprendreAutrementPublicHost,
  isAnimagineXlPublicHost,
  isBirefnetPublicHost,
  isFlorence2PublicHost,
  isDetecteurIaPublicHost,
  isHomeAssistantPublicHost,
  isQrcodesPublicHost,
  isResasSystemPublicHost,
  isReveilPublicHost,
  isRuinedFooocusPublicHost,
  isStableDiffusionPublicHost,
  isTtsPublicHost,
  isPhotomakerPublicHost,
  METUBE_LANDING_URL,
  PHOTOMAKER_CARD_URL,
  PDF_LANDING_URL,
  FLORENCE2_LANDING_URL,
  PHOTOBOOTH_LANDING_URL,
  PSITRANSFER_LANDING_URL,
  QRCODES_LANDING_URL,
  APPRENDRE_AUTREMENT_LANDING_URL,
  DETECTEUR_IA_LANDING_URL,
  RESAS_SYSTEM_LANDING_URL,
  REVEIL_LANDING_URL,
  RUINEDFOOOCUS_LANDING_URL,
  STABLEDIFFUSION_LANDING_URL,
  TTS_LANDING_URL,
  BIREFNET_LANDING_URL,
  FAVORIS_CARD_OPEN_BOOKMARKS_URL,
  FAVORIS_KARAKEEP_BOOKMARKS_PATH,
  resolveRequestHost,
} from '@/utils/productLandingHosts';
import { handleCatalogProductLanding } from '@/utils/productLandingMiddleware';
import {
  isHostWithoutSiteChrome,
  isProductLandingNextAssetPath,
} from '@/utils/siteChrome';
import {
  FAVORIS_GATE_MAX_AGE_SEC,
  FAVORIS_IAHOME_GATE_COOKIE,
  FAVORIS_KARAKEEP_BIND_COOKIE,
  hasFavorisIahomeGate,
  isKarakeepSessionLinkedToIahomeUser,
  issueFavorisGateToken,
  readFavorisGatePayload,
  validateFavorisModuleTokenDetailed,
} from '@/utils/favorisKarakeepGate';

// Routes protégées qui nécessitent une authentification
const protectedRoutes = [
  '/stablediffusion-proxy',
  '/stablediffusion-direct',
  '/stablediffusion-iframe',
  '/stablediffusion-iframe-secure',
  '/stablediffusion-simple',
  '/stablediffusion-redirect',
  '/simple-stablediffusion',
  '/module',
  '/modules-access',
  '/secure-access',
  '/admin/dashboard'
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = request.headers.get('host') || '';
  const xForwardedHost = request.headers.get('x-forwarded-host') || '';
  const host = resolveRequestHost(request);

  // Ne pas proxyfier /_next/static, /images, etc. vers les backends — sinon landings sans CSS.
  if (isProductLandingNextAssetPath(pathname) && isHostWithoutSiteChrome(host)) {
    return NextResponse.next();
  }

  const catalogLanding = handleCatalogProductLanding(request, host, pathname);
  if (catalogLanding) {
    return catalogLanding;
  }

  // Structure site — catalogue canonique /applis (e-mails, HeaderQuickNav)
  if (isIahomeMainHost(host) && request.method === 'GET') {
    if (pathname === '/applications' || pathname === '/applications/') {
      const dest = request.nextUrl.clone();
      dest.pathname = '/applis';
      return NextResponse.redirect(dest, 308);
    }
    if (pathname === '/applis/choisir' || pathname === '/applis/choisir/') {
      const dest = request.nextUrl.clone();
      dest.pathname = '/applis';
      return NextResponse.redirect(dest, 308);
    }
    if (pathname === '/applis' || pathname === '/applis/') {
      const url = request.nextUrl.clone();
      url.pathname = '/applications';
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith('/applis/')) {
      const url = request.nextUrl.clone();
      url.pathname = `/applications${pathname.slice('/applis'.length)}`;
      return NextResponse.rewrite(url);
    }
    if (pathname === '/entreprises/former' || pathname.startsWith('/entreprises/former/')) {
      return NextResponse.redirect(new URL('/formation', request.url), 308);
    }
    if (pathname === '/entreprises/developper' || pathname.startsWith('/entreprises/developper/')) {
      const dest = new URL('/contact', request.url);
      dest.searchParams.set('type', 'project');
      return NextResponse.redirect(dest, 308);
    }
  }
  // Ancienne landing exemple → sous-domaine public
  if (request.method === 'GET' && pathname.startsWith('/exemple-seo/code-learning')) {
    return NextResponse.redirect(`${CODE_LEARNING_LANDING_URL}/`, 301);
  }

  // Landing publique sur code-learning.iahome.fr
  if (isCodeLearningPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/code-learning';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/code-learning';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/code-learning';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur detecteur-ia.iahome.fr
  if (isDetecteurIaPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/detecteur-ia';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/detecteur-ia';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/ai-detector' || pathname.startsWith('/ai-detector/')) {
      const dest = new URL('https://iahome.fr/ai-detector');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/ai-detector');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/detecteur-ia';
      return NextResponse.rewrite(url);
    }
  }

  // API JSON PsiTransfer sur le sous-domaine public (extensions .json exclues par le matcher général)
  if (
    isPsitransferPublicHost(host) &&
    (pathname === '/config.json' ||
      pathname === '/lang.json' ||
      /^\/[^/]+\.json$/.test(pathname) ||
      pathname.startsWith('/files/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = `/api/proxy-psitransfer/${subPath}`;
    return NextResponse.rewrite(url);
  }

  // Assets statiques PsiTransfer sur le sous-domaine public (matcher inclut /assets et /app)
  if (
    isPsitransferPublicHost(host) &&
    (pathname.startsWith('/assets/') || pathname.startsWith('/app/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = `/api/proxy-psitransfer/${subPath}`;
    return NextResponse.rewrite(url);
  }

  // psitransfer.iahome.fr : landing SEO sans token, app + partages via proxy Docker
  if (isPsitransferPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/psitransfer';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/psitransfer';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      const url = request.nextUrl.clone();
      if (token) {
        // App avec jeton (accès direct historique psitransfer.iahome.fr/?token=)
        url.pathname = '/api/proxy-psitransfer';
        return NextResponse.rewrite(url);
      }
      url.pathname = '/product-landing/psitransfer';
      return NextResponse.rewrite(url);
    }
    // Liens de partage, assets, API… → service PsiTransfer (:8087)
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/proxy-psitransfer/${subPath}` : '/api/proxy-psitransfer';
    return NextResponse.rewrite(url);
  }

  // cv.iahome.fr : landing SEO sur /, app via proxy vers cv-generator (:3003)
  if (isCvGeneratorPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/cv-generator';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/cv-generator';
      return NextResponse.rewrite(url);
    }
    if ((pathname === '/' || pathname === '') && !request.nextUrl.searchParams.get('token')) {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/cv-generator';
      return NextResponse.rewrite(url);
    }
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/proxy-cv-generator/${subPath}` : '/api/proxy-cv-generator';
    return NextResponse.rewrite(url);
  }

  // favoris.iahome.fr : landing SEO sur /, Karakeep via proxy (PC 127.0.0.1:3004)
  if (isFavorisPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/favoris';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/favoris';
      return NextResponse.rewrite(url);
    }

    const gateCookieValue = request.cookies.get(FAVORIS_IAHOME_GATE_COOKIE)?.value;
    const bindCookieValue = request.cookies.get(FAVORIS_KARAKEEP_BIND_COOKIE)?.value;
    const gateCookie = await hasFavorisIahomeGate(gateCookieValue);
    const gateUser = await readFavorisGatePayload(gateCookieValue);
    const tokenParam = request.nextUrl.searchParams.get('token');
    const favorisCookieHeader = request.headers.get('cookie');
    const karakeepLinked =
      gateUser && gateCookieValue !== '1'
        ? await isKarakeepSessionLinkedToIahomeUser(
            gateUser,
            favorisCookieHeader,
            bindCookieValue
          )
        : false;

    const favorisEstablishRedirect = (returnTo: string) => {
      const dest = request.nextUrl.clone();
      dest.pathname = '/iahome/session';
      dest.searchParams.set('returnTo', returnTo);
      return NextResponse.redirect(dest, 302);
    };

    if (
      pathname === '/iahome/session' ||
      pathname.startsWith('/iahome/session/')
    ) {
      const url = request.nextUrl.clone();
      url.pathname = '/api/favoris-karakeep/establish-session';
      return NextResponse.rewrite(url);
    }

    if (tokenParam && (request.method === 'GET' || request.method === 'HEAD')) {
      const access = await validateFavorisModuleTokenDetailed(tokenParam);
      if (access) {
        const dest = request.nextUrl.clone();
        dest.searchParams.delete('token');
        const deepReturn =
          pathname && pathname !== '/' && pathname !== ''
            ? pathname
            : FAVORIS_KARAKEEP_BOOKMARKS_PATH;
        dest.pathname = '/iahome/session';
        dest.searchParams.set('returnTo', deepReturn);
        const response = NextResponse.redirect(dest, 302);
        response.cookies.set(
          FAVORIS_IAHOME_GATE_COOKIE,
          await issueFavorisGateToken({
            userId: access.userId,
            userEmail: access.userEmail,
            moduleId: 'favoris',
          }),
          {
            maxAge: FAVORIS_GATE_MAX_AGE_SEC,
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            path: '/',
          }
        );
        response.cookies.set(FAVORIS_KARAKEEP_BIND_COOKIE, '', {
          maxAge: 0,
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          path: '/',
        });
        return response;
      }
      const card = new URL('https://iahome.fr/card/favoris');
      card.searchParams.set('tokenError', '1');
      return NextResponse.redirect(card, 302);
    }

    if (pathname === '/dashboard' || pathname === '/dashboard/') {
      const dest = request.nextUrl.clone();
      dest.pathname = '/';
      return NextResponse.redirect(dest, 302);
    }

    const needsKarakeepLogin =
      pathname === '/signin' ||
      pathname.startsWith('/signin/') ||
      pathname === '/sign-up' ||
      pathname.startsWith('/sign-up/');

    if (gateCookie && needsKarakeepLogin) {
      if (gateUser && gateCookieValue !== '1' && !karakeepLinked) {
        return favorisEstablishRedirect(FAVORIS_KARAKEEP_BOOKMARKS_PATH);
      }
    }

    if (
      gateCookieValue === '1' &&
      !pathname.startsWith('/api/') &&
      pathname !== '/sitemap.xml' &&
      pathname !== '/robots.txt'
    ) {
      const legacy = NextResponse.redirect(
        new URL(FAVORIS_CARD_OPEN_BOOKMARKS_URL),
        302
      );
      legacy.cookies.set(FAVORIS_IAHOME_GATE_COOKIE, '', {
        maxAge: 0,
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
      });
      return legacy;
    }

    const isLandingRoot = pathname === '/' || pathname === '';

    if (isProductLandingNextAssetPath(pathname)) {
      return NextResponse.next();
    }

    const isKarakeepStatic =
      pathname.startsWith('/karakeep-assets/') ||
      pathname.startsWith('/icons/') ||
      pathname.startsWith('/favicon') ||
      pathname === '/manifest.webmanifest' ||
      pathname.startsWith('/_next/');

    if (!isLandingRoot && !isKarakeepStatic && !gateCookie) {
      return NextResponse.redirect(new URL(FAVORIS_CARD_OPEN_BOOKMARKS_URL), 302);
    }

    if (isLandingRoot && !gateCookie) {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/favoris';
      return NextResponse.rewrite(url);
    }

    if (
      isLandingRoot &&
      gateCookie &&
      gateUser &&
      gateCookieValue !== '1' &&
      !karakeepLinked
    ) {
      return favorisEstablishRedirect(FAVORIS_KARAKEEP_BOOKMARKS_PATH);
    }

    if (
      !isLandingRoot &&
      !isKarakeepStatic &&
      gateCookie &&
      gateUser &&
      gateCookieValue !== '1' &&
      !karakeepLinked
    ) {
      const returnTo =
        pathname && pathname !== '/' && pathname !== ''
          ? pathname
          : FAVORIS_KARAKEEP_BOOKMARKS_PATH;
      return favorisEstablishRedirect(returnTo);
    }

    if (pathname.startsWith('/karakeep-assets/')) {
      return NextResponse.next();
    }

    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    if (subPath.startsWith('_next/')) {
      if (isProductLandingNextAssetPath(pathname)) {
        return NextResponse.next();
      }
      url.pathname = `/karakeep-assets/${subPath.slice('_next/'.length)}`;
    } else {
      url.pathname = subPath
        ? `/api/proxy-favoris/${subPath}`
        : '/api/proxy-favoris';
    }
    return NextResponse.rewrite(url);
  }

  // Landing publique sur pdf.iahome.fr — app via iahome.fr/pdf?token=
  if (isPdfPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/pdf';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/pdf';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/pdf' || pathname.startsWith('/pdf/')) {
      const dest = new URL('https://iahome.fr/pdf');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/pdf');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/pdf';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur metube.iahome.fr
  if (isMetubePublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/metube';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/metube';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/metube' || pathname.startsWith('/metube/')) {
      const dest = new URL('https://iahome.fr/metube');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/metube';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur animaginexl.iahome.fr — la landing mène vers la
  // page de présentation https://iahome.fr/card/animagine-xl (modèle MeTube).
  if (isAnimagineXlPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/animaginexl';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/animaginexl';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const url = request.nextUrl.clone();
        url.pathname = '/api/proxy-landing-backend/animaginexl';
        return NextResponse.rewrite(url);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/animaginexl';
      return NextResponse.rewrite(url);
    }
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath
      ? `/api/proxy-landing-backend/animaginexl/${subPath}`
      : '/api/proxy-landing-backend/animaginexl';
    return NextResponse.rewrite(url);
  }

  // homeassistant.iahome.fr → reverse proxy vers les ressources (8123 / codes-ha).
  if (isHomeAssistantPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/homeassistant';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/homeassistant';
      return NextResponse.rewrite(url);
    }
    if ((pathname === '/' || pathname === '') && !request.nextUrl.searchParams.get('token')) {
      const landingUrl = request.nextUrl.clone();
      landingUrl.pathname = '/product-landing/homeassistant';
      return NextResponse.rewrite(landingUrl);
    }

    const url = request.nextUrl.clone();

    // La page publique homeassistant.iahome.fr charge styles.css/app.js en relatif.
    // Ils doivent passer par la route proxy embed, sinon Next retourne 404.
    if (
      pathname === '/styles.css' ||
      pathname === '/app.js' ||
      pathname === '/codes-cartes.json' ||
      pathname === '/manuel-home-assistant.pdf' ||
      pathname.startsWith('/screenshots/')
    ) {
      url.pathname = `/api/proxy-homeassistant${pathname}`;
      const headers = new Headers(request.headers);
      headers.set('x-homeassistant-embed', '1');
      return NextResponse.rewrite(url, { request: { headers } });
    }

    let upstreamPath = pathname;
    if (upstreamPath === '/' || upstreamPath === '') {
      upstreamPath = '';
    } else if (
      upstreamPath === '/product-landing/homeassistant' ||
      upstreamPath.startsWith('/product-landing/homeassistant/')
    ) {
      upstreamPath = upstreamPath.slice('/product-landing/homeassistant'.length) || '';
    }
    url.pathname = upstreamPath
      ? `/api/proxy-homeassistant${upstreamPath.startsWith('/') ? upstreamPath : `/${upstreamPath}`}`
      : '/api/proxy-homeassistant';
    return NextResponse.rewrite(url);
  }

  // Landing publique sur administration.iahome.fr — gratuite, sans token.
  // La landing mène vers la passerelle https://iahome.fr/administration (connexion e-mail).
  if (isAdministrationPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/administration';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/administration';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/administration';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur birefnet.iahome.fr — la landing mène vers la fiche
  // https://iahome.fr/card/birefnet ; l'app s'ouvre sur la passerelle token
  // https://iahome.fr/birefnet?token=… (modèle Animagine XL).
  if (isBirefnetPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/birefnet';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/birefnet';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/birefnet' || pathname.startsWith('/birefnet/')) {
      const dest = new URL('https://iahome.fr/birefnet');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const url = request.nextUrl.clone();
        url.pathname = '/api/proxy-landing-backend/birefnet';
        return NextResponse.rewrite(url);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/birefnet';
      return NextResponse.rewrite(url);
    }
    const birefnetUrl = request.nextUrl.clone();
    const birefnetPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    birefnetUrl.pathname = birefnetPath
      ? `/api/proxy-landing-backend/birefnet/${birefnetPath}`
      : '/api/proxy-landing-backend/birefnet';
    return NextResponse.rewrite(birefnetUrl);
  }

  // Landing publique sur florence2.iahome.fr — fiche iahome.fr/card/florence-2 ;
  // app via iahome.fr/florence-2?token=… (modèle BiRefNet / Animagine XL).
  if (isFlorence2PublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/florence2';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/florence2';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/florence-2' || pathname.startsWith('/florence-2/')) {
      const dest = new URL('https://iahome.fr/florence-2');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const url = request.nextUrl.clone();
        url.pathname = '/api/proxy-landing-backend/florence2';
        return NextResponse.rewrite(url);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/florence2';
      return NextResponse.rewrite(url);
    }
    const florenceUrl = request.nextUrl.clone();
    const florencePath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    florenceUrl.pathname = florencePath
      ? `/api/proxy-landing-backend/florence2/${florencePath}`
      : '/api/proxy-landing-backend/florence2';
    return NextResponse.rewrite(florenceUrl);
  }

  // Landing publique sur qrcodes.iahome.fr — les autres chemins sont proxyés
  // vers le service QR Codes (:7006) pour préserver l'app et les redirections /r/.
  if (isQrcodesPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/qrcodes';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/qrcodes';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        // Ancien accès direct à l'app (qrcodes.iahome.fr/?token=…) → nouvelle
        // passerelle sur le domaine principal (iahome.fr/qrcodes?token=…).
        const dest = new URL('https://iahome.fr/qrcodes');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/qrcodes';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/qrcodes' || pathname === '/qrcodes/') {
      const token = request.nextUrl.searchParams.get('token');
      const dest = new URL('https://iahome.fr/qrcodes');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname.startsWith('/manage/')) {
      const qrId = pathname.slice('/manage/'.length).replace(/\/$/, '');
      const token = request.nextUrl.searchParams.get('token');
      const dest = new URL(`https://iahome.fr/qrcodes/manage/${encodeURIComponent(qrId)}`);
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    // Redirections dynamiques imprimées (ex. QR physique → /r/{qr_id}) : Supabase via Next
    const qrcodesRedirectMatch = pathname.match(/^\/r\/([^/]+)\/?$/);
    if (qrcodesRedirectMatch) {
      const url = request.nextUrl.clone();
      url.pathname = `/api/qr/redirect/${encodeURIComponent(qrcodesRedirectMatch[1])}`;
      return NextResponse.rewrite(url);
    }
    // App / redirections QR / API / gestion → service QR Codes
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/qr-proxy/${subPath}` : '/api/qr-proxy';
    return NextResponse.rewrite(url);
  }

  // Landing publique sur ruinedfooocus.iahome.fr
  if (isRuinedFooocusPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/ruinedfooocus';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/ruinedfooocus';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/ruinedfooocus' || pathname.startsWith('/ruinedfooocus/')) {
      const dest = new URL('https://iahome.fr/ruinedfooocus');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/ruinedfooocus');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/ruinedfooocus';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur stablediffusion.iahome.fr
  if (isStableDiffusionPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/stablediffusion';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/stablediffusion';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/stablediffusion' || pathname.startsWith('/stablediffusion/')) {
      const dest = new URL('https://iahome.fr/stablediffusion');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/stablediffusion');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/stablediffusion';
      return NextResponse.rewrite(url);
    }
  }

  // photomaker.iahome.fr : landing SEO publique, app Gradio via proxy si jeton
  if (isPhotomakerPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/photomaker';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/photomaker';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (!token) {
        const url = request.nextUrl.clone();
        url.pathname = '/product-landing/photomaker';
        return NextResponse.rewrite(url);
      }
    }
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath
      ? `/api/proxy-landing-backend/photomaker/${subPath}`
      : '/api/proxy-landing-backend/photomaker';
    return NextResponse.rewrite(url);
  }

  // Landing publique sur tts.iahome.fr
  if (isTtsPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/tts';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/tts';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/tts');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/tts';
      return NextResponse.rewrite(url);
    }
    const ttsUrl = request.nextUrl.clone();
    const ttsPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    ttsUrl.pathname = ttsPath
      ? `/api/proxy-landing-backend/tts/${ttsPath}`
      : '/api/proxy-landing-backend/tts';
    return NextResponse.rewrite(ttsUrl);
  }

  // Landing publique sur resas.iahome.fr
  if (isResasSystemPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/resas-system';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/resas-system';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/resas-system' || pathname.startsWith('/resas-system/')) {
      const dest = new URL('https://iahome.fr/resas-system');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/resas-system');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/resas-system';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur apprendre-autrement.iahome.fr
  if (isApprendreAutrementPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/apprendre-autrement';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/apprendre-autrement';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/apprendre-autrement' || pathname.startsWith('/apprendre-autrement/')) {
      const dest = new URL('https://iahome.fr/apprendre-autrement');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/apprendre-autrement');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/apprendre-autrement';
      return NextResponse.rewrite(url);
    }
  }

  // Landing publique sur reveil.iahome.fr
  if (isReveilPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/reveil';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/reveil';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/reveil' || pathname.startsWith('/reveil/')) {
      const dest = new URL('https://iahome.fr/reveil');
      const token = request.nextUrl.searchParams.get('token');
      if (token) dest.searchParams.set('token', token);
      return NextResponse.redirect(dest.toString(), 302);
    }
    if (pathname === '/' || pathname === '') {
      const token = request.nextUrl.searchParams.get('token');
      if (token) {
        const dest = new URL('https://iahome.fr/reveil');
        dest.searchParams.set('token', token);
        return NextResponse.redirect(dest.toString(), 302);
      }
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/reveil';
      return NextResponse.rewrite(url);
    }
  }

  // Ancien host → landing SEO reveil.iahome.fr
  if (
    host === 'reveil-intelligent.iahome.fr' ||
    host === 'www.reveil-intelligent.iahome.fr'
  ) {
    const dest = new URL(`${REVEIL_LANDING_URL}/`);
    const token = request.nextUrl.searchParams.get('token');
    if (token) {
      dest.pathname = '/';
      const app = new URL('https://iahome.fr/reveil');
      app.searchParams.set('token', token);
      return NextResponse.redirect(app.toString(), 302);
    }
    return NextResponse.redirect(dest.toString(), 301);
  }

  // Landing publique sur photobooth.iahome.fr
  if (isPhotoboothPublicHost(host)) {
    if (pathname === '/sitemap.xml') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-sitemaps/photobooth';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/robots.txt') {
      const url = request.nextUrl.clone();
      url.pathname = '/api/product-robots/photobooth';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/' || pathname === '') {
      const url = request.nextUrl.clone();
      url.pathname = '/product-landing/photobooth';
      return NextResponse.rewrite(url);
    }
  }

  // App PsiTransfer (proxy interne iframe → service :8087)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/psitransfer/embed' || pathname.startsWith('/psitransfer/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/psitransfer/embed'
        ? ''
        : pathname.slice('/psitransfer/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-psitransfer/${subPath}`
      : '/api/proxy-psitransfer';
    return NextResponse.rewrite(url);
  }

  // App PDF+ (proxy interne iframe → Stirling :8080)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/pdf/embed' ||
      pathname === '/pdf/embed/' ||
      pathname.startsWith('/pdf/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/pdf/embed' || pathname === '/pdf/embed/'
        ? ''
        : pathname.slice('/pdf/embed/'.length);
    url.pathname = subPath ? `/api/proxy-pdf/${subPath}` : '/api/proxy-pdf';
    return NextResponse.rewrite(url);
  }

  // App Vote en ligne (proxy interne iframe → service :7890)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/vote/embed' || pathname.startsWith('/vote/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/vote/embed'
        ? ''
        : pathname.slice('/vote/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-vote-embed/${subPath}`
      : '/api/proxy-vote-embed';
    return NextResponse.rewrite(url);
  }

  // App MeTube (proxy interne iframe → service :8081)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/metube/embed' || pathname.startsWith('/metube/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/metube/embed'
        ? ''
        : pathname.slice('/metube/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-metube-embed/${subPath}`
      : '/api/proxy-metube-embed';
    return NextResponse.rewrite(url);
  }

  // MeTube Socket.IO : pathname + "socket.io" → /metube/embedsocket.io (sans slash)
  if (
    isIahomeMainHost(host) &&
    (pathname.startsWith('/metube/embedsocket.io') ||
      pathname.startsWith('/metube/embed/socket.io'))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = '/api/proxy-metube-socket';
    return NextResponse.rewrite(url);
  }

  // App QR Codes (proxy interne iframe → service :7006), façon MeTube /qrcodes/embed
  if (
    isIahomeMainHost(host) &&
    (pathname === '/qrcodes/embed' || pathname.startsWith('/qrcodes/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/qrcodes/embed'
        ? ''
        : pathname.slice('/qrcodes/embed/'.length);
    url.pathname = subPath
      ? `/api/qr-proxy/${subPath}`
      : '/api/qr-proxy';
    return NextResponse.rewrite(url);
  }

  // App Photobooth (proxy interne iframe → service :7885)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/photobooth/embed' || pathname.startsWith('/photobooth/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/photobooth/embed'
        ? ''
        : pathname.slice('/photobooth/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-photobooth/${subPath}`
      : '/api/proxy-photobooth';
    return NextResponse.rewrite(url);
  }

  // App TTS XTTS (proxy interne iframe → :8101)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/tts/embed' ||
      pathname === '/tts/embed/' ||
      pathname.startsWith('/tts/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/tts/embed' || pathname === '/tts/embed/'
        ? ''
        : pathname.slice('/tts/embed/'.length);
    url.pathname = subPath ? `/api/proxy-tts/${subPath}` : '/api/proxy-tts';
    return NextResponse.rewrite(url);
  }

  // App RuinedFooocus (proxy interne iframe → service :7870)
  // root Gradio doit finir par / (réécrit dans le proxy) ; l’URL page peut être sans slash (Next trailingSlash).
  if (
    isIahomeMainHost(host) &&
    (pathname === '/ruinedfooocus/embed' ||
      pathname === '/ruinedfooocus/embed/' ||
      pathname.startsWith('/ruinedfooocus/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/ruinedfooocus/embed' || pathname === '/ruinedfooocus/embed/'
        ? ''
        : pathname.slice('/ruinedfooocus/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-ruinedfooocus/${subPath}`
      : '/api/proxy-ruinedfooocus';
    return NextResponse.rewrite(url);
  }

  // App Stable Diffusion (proxy interne iframe → service :7880)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/stablediffusion/embed' ||
      pathname === '/stablediffusion/embed/' ||
      pathname.startsWith('/stablediffusion/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/stablediffusion/embed' || pathname === '/stablediffusion/embed/'
        ? ''
        : pathname.slice('/stablediffusion/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-stablediffusion/${subPath}`
      : '/api/proxy-stablediffusion';
    return NextResponse.rewrite(url);
  }

  // App Animagine XL (proxy interne iframe → Gradio :7883), comme /stablediffusion/embed
  if (
    isIahomeMainHost(host) &&
    (pathname === '/animagine-xl/embed' ||
      pathname === '/animagine-xl/embed/' ||
      pathname.startsWith('/animagine-xl/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/animagine-xl/embed' || pathname === '/animagine-xl/embed/'
        ? ''
        : pathname.slice('/animagine-xl/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-landing-backend/animaginexl/${subPath}`
      : '/api/proxy-landing-backend/animaginexl';
    return NextResponse.rewrite(url);
  }

  // App Home Assistant (proxy interne iframe → :8123), comme /metube/embed
  if (
    isIahomeMainHost(host) &&
    (pathname === '/homeassistant/embed' ||
      pathname === '/homeassistant/embed/' ||
      pathname.startsWith('/homeassistant/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/homeassistant/embed' || pathname === '/homeassistant/embed/'
        ? ''
        : pathname.slice('/homeassistant/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-homeassistant/${subPath}`
      : '/api/proxy-homeassistant';
    const headers = new Headers(request.headers);
    headers.set('x-homeassistant-embed', '1');
    return NextResponse.rewrite(url, { request: { headers } });
  }

  // App BiRefNet (proxy interne iframe → Gradio :7882), façon Animagine XL
  if (
    isIahomeMainHost(host) &&
    (pathname === '/birefnet/embed' ||
      pathname === '/birefnet/embed/' ||
      pathname.startsWith('/birefnet/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/birefnet/embed' || pathname === '/birefnet/embed/'
        ? ''
        : pathname.slice('/birefnet/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-birefnet/${subPath}`
      : '/api/proxy-birefnet';
    return NextResponse.rewrite(url);
  }

  // App Florence-2 (proxy interne iframe → Gradio :7884)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/florence-2/embed' ||
      pathname === '/florence-2/embed/' ||
      pathname.startsWith('/florence-2/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/florence-2/embed' || pathname === '/florence-2/embed/'
        ? ''
        : pathname.slice('/florence-2/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-florence-2/${subPath}`
      : '/api/proxy-florence-2';
    return NextResponse.rewrite(url);
  }

  // App Resas System (proxy interne iframe → service :5000)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/resas-system/embed' || pathname.startsWith('/resas-system/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/resas-system/embed'
        ? ''
        : pathname.slice('/resas-system/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-resas-system/${subPath}`
      : '/api/proxy-resas-system';
    return NextResponse.rewrite(url);
  }

  // App Apprendre Autrement (proxy interne iframe → service :9001)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/apprendre-autrement/embed' || pathname.startsWith('/apprendre-autrement/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/apprendre-autrement/embed'
        ? ''
        : pathname.slice('/apprendre-autrement/embed/'.length);
    url.pathname = subPath
      ? `/api/proxy-apprendre-autrement/${subPath}`
      : '/api/proxy-apprendre-autrement';
    return NextResponse.rewrite(url);
  }

  // Favoris / Karakeep : plus d’embed iahome.fr — redirection vers le sous-domaine dédié
  if (
    isIahomeMainHost(host) &&
    (pathname === '/favoris/embed' || pathname.startsWith('/favoris/embed/'))
  ) {
    const subPath =
      pathname === '/favoris/embed' || pathname === '/favoris/embed/'
        ? ''
        : pathname.slice('/favoris/embed/'.length);
    const dest = new URL(subPath ? `/${subPath}` : '/', 'https://favoris.iahome.fr');
    dest.search = request.nextUrl.search;
    return NextResponse.redirect(dest, 308);
  }

  // App Réveil Intelligent (proxy interne iframe → service :7891)
  if (
    isIahomeMainHost(host) &&
    (pathname === '/reveil/embed' ||
      pathname === '/reveil/embed/' ||
      pathname.startsWith('/reveil/embed/'))
  ) {
    const url = request.nextUrl.clone();
    const subPath =
      pathname === '/reveil/embed' || pathname === '/reveil/embed/'
        ? ''
        : pathname.slice('/reveil/embed/'.length);
    url.pathname = subPath ? `/api/proxy-reveil/${subPath}` : '/api/proxy-reveil';
    return NextResponse.rewrite(url);
  }

  // App PDF+ sans token → landing publique (pdf.iahome.fr)
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/pdf' || pathname === '/pdf/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/pdf', request.url), 302);
    }
    return NextResponse.redirect(`${PDF_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique sur le sous-domaine (MeTube)
  if (
    request.method === 'GET' &&
    isIahomeMainHost(host) &&
    pathname === '/metube' &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/metube', request.url), 302);
    }
    return NextResponse.redirect(`${METUBE_LANDING_URL}/`, 302);
  }

  // App QR Codes sans token → landing publique (qrcodes.iahome.fr)
  if (
    request.method === 'GET' &&
    isIahomeMainHost(host) &&
    pathname === '/qrcodes' &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/qrcodes', request.url), 302);
    }
    return NextResponse.redirect(`${QRCODES_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique RuinedFooocus (sous-domaine).
  // Avec ?token= → passerelle /ruinedfooocus → /ruinedfooocus/embed (Gradio).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/ruinedfooocus' || pathname === '/ruinedfooocus/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/ruinedfooocus', request.url), 302);
    }
    return NextResponse.redirect(`${RUINEDFOOOCUS_LANDING_URL}/`, 302);
  }


  // App TTS sans token → landing publique (tts.iahome.fr)
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/tts' || pathname === '/tts/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/tts', request.url), 302);
    }
    return NextResponse.redirect(`${TTS_LANDING_URL}/`, 302);
  }

  // App BiRefNet sans token → landing publique (birefnet.iahome.fr)
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/birefnet' || pathname === '/birefnet/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/birefnet', request.url), 302);
    }
    return NextResponse.redirect(`${BIREFNET_LANDING_URL}/`, 302);
  }
  // App sans token → landing publique Stable Diffusion (sous-domaine).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/stablediffusion' || pathname === '/stablediffusion/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/stablediffusion', request.url), 302);
    }
    return NextResponse.redirect(`${STABLEDIFFUSION_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique Resas (sous-domaine).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/resas-system' || pathname === '/resas-system/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/resas-system', request.url), 302);
    }
    return NextResponse.redirect(`${RESAS_SYSTEM_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique Apprendre Autrement (sous-domaine).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/apprendre-autrement' || pathname === '/apprendre-autrement/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/apprendre-autrement', request.url), 302);
    }
    return NextResponse.redirect(`${APPRENDRE_AUTREMENT_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique Réveil (sous-domaine).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/reveil' || pathname === '/reveil/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/reveil', request.url), 302);
    }
    return NextResponse.redirect(`${REVEIL_LANDING_URL}/`, 302);
  }

  // App Florence-2 sans token → landing publique (florence2.iahome.fr)
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/florence-2' || pathname === '/florence-2/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/florence2', request.url), 302);
    }
    return NextResponse.redirect(`${FLORENCE2_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique sur le sous-domaine
  if (
    request.method === 'GET' &&
    isIahomeMainHost(host) &&
    pathname === '/psitransfer' &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/psitransfer', request.url), 302);
    }
    return NextResponse.redirect(`${PSITRANSFER_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique sur le sous-domaine
  if (
    request.method === 'GET' &&
    isIahomeMainHost(host) &&
    pathname === '/photobooth' &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/photobooth', request.url), 302);
    }
    return NextResponse.redirect(`${PHOTOBOOTH_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique sur le sous-domaine
  if (
    request.method === 'GET' &&
    isIahomeMainHost(host) &&
    pathname === '/code-learning' &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/code-learning', request.url), 302);
    }
    return NextResponse.redirect(`${CODE_LEARNING_LANDING_URL}/`, 302);
  }

  // App sans token → landing publique Détecteur IA (sous-domaine).
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    isIahomeMainHost(host) &&
    (pathname === '/ai-detector' || pathname === '/ai-detector/') &&
    !request.nextUrl.searchParams.get('token')
  ) {
    if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      return NextResponse.redirect(new URL('/product-landing/detecteur-ia', request.url), 302);
    }
    return NextResponse.redirect(`${DETECTEUR_IA_LANDING_URL}/`, 302);
  }

  // Normaliser les URL avec paramètres techniques (301/308 → URL canonique sans _v, _h, …)
  if (request.method === 'GET') {
    const u = new URL(request.url);
    let stripped = false;
    for (const key of CACHE_BUST_QUERY_KEYS) {
      if (u.searchParams.has(key)) {
        u.searchParams.delete(key);
        stripped = true;
      }
    }
    if (stripped) {
      return NextResponse.redirect(u, 308);
    }
  }

  // Hi3DGen : sur localhost:8095, la racine sert l'app (réécriture — l'URL reste http://…:8095/)
  if ((hostname === 'localhost:8095' || hostname === '127.0.0.1:8095') && (pathname === '/' || pathname === '')) {
    const url = request.nextUrl.clone();
    url.pathname = '/card/hi3dgen';
    return NextResponse.rewrite(url);
  }

  // Hunyuan3D (sous-domaine legacy) → Hi3DGen intégré dans Next.js
  if (
    (hostname === 'hunyuan3d.iahome.fr' || hostname === 'www.hunyuan3d.iahome.fr') &&
    (pathname === '/' || pathname === '')
  ) {
    const url = request.nextUrl.clone();
    url.pathname = '/card/hi3dgen';
    return NextResponse.rewrite(url);
  }

  // Protection LibreSpeed : Si accès via librespeed.iahome.fr
  // Avec Redirect Rules Cloudflare, cette protection est déjà gérée par Redirect Rules
  // Le middleware ne fait que vérifier le token et laisser passer si valide
  const isLibreSpeed = hostname === 'librespeed.iahome.fr' || 
                       hostname.includes('librespeed.iahome.fr') ||
                       xForwardedHost === 'librespeed.iahome.fr' ||
                       xForwardedHost.includes('librespeed.iahome.fr');
  
  if (isLibreSpeed) {
    const token = request.nextUrl.searchParams.get('token');
    
    
    if (token) {
      // Token présent - laisser passer vers LibreSpeed
      // Rewrite vers le service LibreSpeed local via Cloudflare Tunnel
      // Ne pas rediriger, laisser Cloudflare Tunnel gérer le routage
      // Le service localhost:8085 sera accessible via Cloudflare Tunnel
      return NextResponse.next();
    } else {
      // Aucun token - Redirect Rules devrait avoir déjà intercepté
      // Si on arrive ici, c'est que Redirect Rules n'a pas fonctionné
      // Rediriger vers la route de protection
      return NextResponse.redirect('https://iahome.fr/api/librespeed-redirect', 302);
    }
  }

  // Middleware simplifié pour éviter les boucles infinies
  // Ne fait que les redirections essentielles
  
  // Vérifier si c'est une route protégée
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  if (isProtectedRoute) {
    // Pour l'instant, rediriger vers la page de connexion
    const loginUrl = new URL('/login', request.url);
    const returnPath = pathname + request.nextUrl.search;
    loginUrl.searchParams.set('redirect', returnPath);
    return NextResponse.redirect(loginUrl);
  }

  // Bloquer complètement /token-generated AVANT toute autre chose
  if (pathname === '/token-generated') {
    // Retourner une 404 immédiatement, sans passer par le reste du middleware
    return new NextResponse('Page non trouvée', { 
      status: 404,
      headers: {
        'Content-Type': 'text/plain',
      }
    });
  }

  // Réécritures Socket.IO (MeTube) — path racine /socket.io ou variante embed
  if (pathname.startsWith('/socket.io')) {
    const url = request.nextUrl.clone();
    url.pathname = '/api/proxy-metube-socket';
    return NextResponse.rewrite(url);
  }

  // Pages admin : pas de cache (toujours fraîches)
  const noCachePaths = ['/admin'];
  if (noCachePaths.some(p => pathname.startsWith(p))) {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/sitemap.xml',
    '/robots.txt',
    '/_next/:path*',
    '/karakeep-assets/:path*',
    // Karakeep tRPC : procédures en /api/trpc/foo.bar (point dans l’URL → exclues du matcher général)
    '/api/trpc',
    '/api/trpc/:path*',
    // Proxies embed + assets PsiTransfer/Photobooth (extensions .css/.js exclues par la règle ci-dessous)
    '/psitransfer/embed/:path*',
    '/photobooth/embed/:path*',
    '/pdf/embed',
    '/pdf/embed/',
    '/pdf/embed/:path*',
    '/vote/embed',
    '/vote/embed/',
    '/vote/embed/:path*',
    '/metube/embed/:path*',
    '/metube/embedsocket.io/:path*',
    '/qrcodes/embed',
    '/qrcodes/embed/',
    '/qrcodes/embed/:path*',
    '/ruinedfooocus/embed',
    '/ruinedfooocus/embed/',
    '/ruinedfooocus/embed/:path*',
    '/tts/embed',
    '/tts/embed/',
    '/tts/embed/:path*',
    '/stablediffusion/embed',
    '/stablediffusion/embed/',
    '/stablediffusion/embed/:path*',
    '/animagine-xl/embed',
    '/animagine-xl/embed/',
    '/animagine-xl/embed/:path*',
    '/birefnet/embed',
    '/birefnet/embed/',
    '/birefnet/embed/:path*',
    '/florence-2/embed',
    '/florence-2/embed/',
    '/florence-2/embed/:path*',
    '/homeassistant/embed',
    '/homeassistant/embed/',
    '/homeassistant/embed/:path*',
    '/resas-system/embed/:path*',
    '/apprendre-autrement/embed/:path*',
    '/favoris/embed',
    '/favoris/embed/',
    '/favoris/embed/:path*',
    '/api/auth/validate',
    '/api/sync',
    '/api/chat',
    '/reveil/embed',
    '/reveil/embed/',
    '/reveil/embed/:path*',
    '/socket.io/:path*',
    '/assets/:path*',
    '/gradio_api/:path*',
    '/media/:path*',
    '/example-assets/:path*',
    '/app/:path*',
    '/config.json',
    '/lang.json',
    '/files/:path*',
    '/styles.css',
    '/theme.css',
    '/custom.css',
    '/app.js',
    '/codes-cartes.json',
    '/manuel-home-assistant.pdf',
    '/screenshots/:path*',
    '/:bucket.json',
    '/((?!_next/static|_next/image|favicon.ico|.*\\.).*)',
  ],
}; 
