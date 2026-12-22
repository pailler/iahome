import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
import {
  appendKarakeepCookies,
  ensureKarakeepSessionForIahomeUser,
  fetchKarakeepSessionEmail,
  karakeepAccountFromIahome,
  signOutKarakeepSession,
} from '@/utils/favorisKarakeepBridge';
import {
  FAVORIS_IAHOME_GATE_COOKIE,
  FAVORIS_KARAKEEP_BIND_COOKIE,
  favorisKarakeepBindCookieOptions,
  isKarakeepSessionSyncedWithGate,
  issueFavorisKarakeepBindToken,
  readFavorisGatePayload,
} from '@/utils/favorisKarakeepGate';
import { FAVORIS_KARAKEEP_BOOKMARKS_PATH, FAVORIS_PUBLIC_ORIGIN } from '@/utils/productLandingHosts';

const FAVORIS_ORIGIN = FAVORIS_PUBLIC_ORIGIN;

function safeReturnTo(request: NextRequest): string {
  const raw =
    request.nextUrl.searchParams.get('returnTo') ||
    FAVORIS_KARAKEEP_BOOKMARKS_PATH;
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

export async function GET(request: NextRequest) {
  const gateRaw = request.cookies.get(FAVORIS_IAHOME_GATE_COOKIE)?.value;
  const gate = await readFavorisGatePayload(gateRaw);
  const bindRaw = request.cookies.get(FAVORIS_KARAKEEP_BIND_COOKIE)?.value;
  const cookieHeader = request.headers.get('cookie');
  const returnTo = safeReturnTo(request);

  if (gateRaw === '1' || !gate) {
    return NextResponse.redirect('https://iahome.fr/card/favoris');
  }

  const expectedAccount = karakeepAccountFromIahome(gate.userId, gate.userEmail);
  const expectedEmail = expectedAccount.email.toLowerCase();
  const sessionEmail = await fetchKarakeepSessionEmail(cookieHeader);

  const alreadySynced = await isKarakeepSessionSyncedWithGate(
    gate,
    cookieHeader,
    bindRaw
  );

  if (
    alreadySynced &&
    sessionEmail === expectedEmail
  ) {
    return NextResponse.redirect(new URL(returnTo, FAVORIS_ORIGIN));
  }

  if (sessionEmail === expectedEmail) {
    const response = NextResponse.redirect(new URL(returnTo, FAVORIS_ORIGIN));
    response.cookies.set(
      FAVORIS_KARAKEEP_BIND_COOKIE,
      await issueFavorisKarakeepBindToken(gate.userId),
      favorisKarakeepBindCookieOptions()
    );
    return response;
  }

  const signOutCookies = await signOutKarakeepSession(cookieHeader);

  const session = await ensureKarakeepSessionForIahomeUser(
    gate.userId,
    gate.userEmail
  );

  if (!session.ok) {
    const dest = new URL('/signin', FAVORIS_ORIGIN);
    dest.searchParams.set('iahome_error', '1');
    const response = NextResponse.redirect(dest);
    appendKarakeepCookies(response, signOutCookies);
    response.cookies.set(FAVORIS_KARAKEEP_BIND_COOKIE, '', {
      ...favorisKarakeepBindCookieOptions(0),
      maxAge: 0,
    });
    return response;
  }

  const response = NextResponse.redirect(new URL(returnTo, FAVORIS_ORIGIN));
  appendKarakeepCookies(response, signOutCookies);
  appendKarakeepCookies(response, session.setCookies);
  response.cookies.set(
    FAVORIS_KARAKEEP_BIND_COOKIE,
    await issueFavorisKarakeepBindToken(gate.userId),
    favorisKarakeepBindCookieOptions()
  );
  return response;
}