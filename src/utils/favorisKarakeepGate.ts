import { karakeepBridgeEmailForUserId } from '@/utils/favorisKarakeepAccount';
import { hasKarakeepSessionCookie } from '@/utils/favorisKarakeepGate.edge';
import { fetchKarakeepSessionEmail } from '@/utils/favorisKarakeepSessionFetch';

export const FAVORIS_IAHOME_GATE_COOKIE = 'favoris_iahome_gate';
/** Lie la session Better Auth Karakeep au userId IAHome qui l’a établie (évite le mélange de comptes). */
export const FAVORIS_KARAKEEP_BIND_COOKIE = 'favoris_karakeep_bind';
export const FAVORIS_GATE_MAX_AGE_SEC = 60 * 60 * 2;

export type FavorisGatePayload = {
  userId: string;
  userEmail?: string;
  moduleId: 'favoris';
};

const textEncoder = new TextEncoder();

function gateSigningSecret(): string {
  return (
    process.env.KARAKEEP_IAHOME_BRIDGE_SECRET ||
    process.env.JWT_SECRET ||
    'iahome-jwt-secret-2024-production-secure-key'
  );
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded =
    value.replace(/-/g, '+').replace(/_/g, '/') +
    '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function hmacKey() {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(gateSigningSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function issueFavorisGateToken(
  payload: FavorisGatePayload
): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = {
    ...payload,
    purpose: 'favoris_iahome_gate',
    iat: now,
    exp: now + FAVORIS_GATE_MAX_AGE_SEC,
  };
  const headerPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(header)));
  const payloadPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(body)));
  const signingInput = `${headerPart}.${payloadPart}`;
  const key = await hmacKey();
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    textEncoder.encode(signingInput)
  );
  const signaturePart = bytesToBase64Url(new Uint8Array(signature));
  return `${signingInput}.${signaturePart}`;
}

export async function readFavorisGatePayload(
  cookieValue: string | undefined
): Promise<FavorisGatePayload | null> {
  if (!cookieValue) return null;
  if (cookieValue === '1') return null;

  const parts = cookieValue.split('.');
  if (parts.length !== 3) return null;

  try {
    const key = await hmacKey();
    const signingInput = `${parts[0]}.${parts[1]}`;
    const sigBytes = new Uint8Array(base64UrlToBytes(parts[2]!));
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(signingInput)
    );
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(parts[1]!))
    ) as Record<string, unknown>;

    const exp = decoded.exp;
    if (typeof exp === 'number' && exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (decoded.purpose !== 'favoris_iahome_gate') return null;
    const userId = decoded.userId;
    if (typeof userId !== 'string' || !userId) return null;
    return {
      userId,
      userEmail:
        typeof decoded.userEmail === 'string' ? decoded.userEmail : undefined,
      moduleId: 'favoris',
    };
  } catch {
    return null;
  }
}

export async function hasFavorisIahomeGate(
  cookieValue: string | undefined
): Promise<boolean> {
  if (cookieValue === '1') return true;
  return (await readFavorisGatePayload(cookieValue)) !== null;
}

type FavorisBindPayload = { userId: string; purpose: 'favoris_karakeep_bind' };

async function verifySignedPayload<T extends { purpose: string }>(
  cookieValue: string | undefined,
  expectedPurpose: string
): Promise<T | null> {
  if (!cookieValue || cookieValue === '1') return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 3) return null;
  try {
    const key = await hmacKey();
    const signingInput = `${parts[0]}.${parts[1]}`;
    const sigBytes = new Uint8Array(base64UrlToBytes(parts[2]!));
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(signingInput)
    );
    if (!valid) return null;
    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(parts[1]!))
    ) as Record<string, unknown>;
    const exp = decoded.exp;
    if (typeof exp === 'number' && exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (decoded.purpose !== expectedPurpose) return null;
    return decoded as T;
  } catch {
    return null;
  }
}

export async function issueFavorisKarakeepBindToken(userId: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = {
    userId,
    purpose: 'favoris_karakeep_bind',
    iat: now,
    exp: now + FAVORIS_GATE_MAX_AGE_SEC,
  };
  const headerPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(header)));
  const payloadPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(body)));
  const signingInput = `${headerPart}.${payloadPart}`;
  const key = await hmacKey();
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    textEncoder.encode(signingInput)
  );
  const signaturePart = bytesToBase64Url(new Uint8Array(signature));
  return `${signingInput}.${signaturePart}`;
}

export async function readFavorisKarakeepBindUserId(
  cookieValue: string | undefined
): Promise<string | null> {
  const decoded = await verifySignedPayload<FavorisBindPayload>(
    cookieValue,
    'favoris_karakeep_bind'
  );
  const userId = decoded?.userId;
  return typeof userId === 'string' && userId ? userId : null;
}

/** Gate IAHome + cookie Karakeep + cookie de liaison → même userId IAHome. */
export async function isKarakeepSessionSyncedWithGate(
  gate: FavorisGatePayload | null,
  cookieHeader: string | null,
  bindCookieValue: string | undefined
): Promise<boolean> {
  if (!gate?.userId) return false;
  if (!hasKarakeepSessionCookie(cookieHeader)) return false;
  const boundUserId = await readFavorisKarakeepBindUserId(bindCookieValue);
  return boundUserId === gate.userId;
}

/**
 * Liaison complète pour l’option A : bind + session Karakeep + email dérivé du userId.
 * Si get-session est indisponible, on fait confiance au bind (évite les boucles).
 */
export async function isKarakeepSessionLinkedToIahomeUser(
  gate: FavorisGatePayload | null,
  cookieHeader: string | null,
  bindCookieValue: string | undefined
): Promise<boolean> {
  if (!(await isKarakeepSessionSyncedWithGate(gate, cookieHeader, bindCookieValue))) {
    return false;
  }
  if (!gate?.userId) return false;

  const sessionEmail = await fetchKarakeepSessionEmail(cookieHeader);
  if (!sessionEmail) return true;

  const expected = karakeepBridgeEmailForUserId(gate.userId).toLowerCase();
  return sessionEmail === expected;
}

export function favorisKarakeepBindCookieOptions(maxAge = FAVORIS_GATE_MAX_AGE_SEC) {
  return {
    maxAge,
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
  };
}

export type FavorisTokenValidation = {
  userId: string;
  userEmail?: string;
};

export async function validateFavorisModuleToken(
  token: string
): Promise<boolean> {
  const details = await validateFavorisModuleTokenDetailed(token);
  return details !== null;
}

/** Vérifie le JWT module IAHome côté Edge (middleware) sans appel HTTP interne. */
async function verifyFavorisModuleAccessJwt(
  token: string
): Promise<FavorisTokenValidation | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const key = await hmacKey();
    const signingInput = `${parts[0]}.${parts[1]}`;
    const sigBytes = new Uint8Array(base64UrlToBytes(parts[2]!));
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(signingInput)
    );
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(parts[1]!))
    ) as Record<string, unknown>;

    const moduleId = String(decoded.moduleId || '').trim().toLowerCase();
    if (moduleId !== 'favoris') return null;

    const userId =
      (typeof decoded.userId === 'string' && decoded.userId) ||
      (typeof decoded.user_id === 'string' && decoded.user_id) ||
      '';
    if (!userId) return null;

    const userEmail =
      (typeof decoded.userEmail === 'string' && decoded.userEmail) ||
      (typeof decoded.user_email === 'string' && decoded.user_email) ||
      (typeof decoded.email === 'string' && decoded.email) ||
      undefined;

    return { userId, userEmail };
  } catch {
    return null;
  }
}

export async function validateFavorisModuleTokenDetailed(
  token: string
): Promise<FavorisTokenValidation | null> {
  const fromEdge = await verifyFavorisModuleAccessJwt(token);
  if (fromEdge) return fromEdge;

  const bases = [
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    process.env.IAHOME_INTERNAL_URL?.replace(/\/$/, ''),
  ].filter((b): b is string => Boolean(b));

  for (const base of bases) {
    try {
      const response = await fetch(`${base}/api/validate-internal-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, moduleId: 'favoris' }),
        cache: 'no-store',
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        userId?: string;
        userEmail?: string;
      };
      if (!data.userId) continue;
      return { userId: data.userId, userEmail: data.userEmail };
    } catch {
      continue;
    }
  }
  return null;
}