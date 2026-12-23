import { createHmac } from 'node:crypto';
import {
  karakeepBridgeDisplayName,
  karakeepBridgeEmailForUserId,
} from '@/utils/favorisKarakeepAccount';
import { hasKarakeepSessionCookie } from '@/utils/favorisKarakeepGate.edge';

const KARAKEEP_PUBLIC_ORIGIN = 'https://favoris.iahome.fr';

function bridgeSecret(): string {
  return (
    process.env.KARAKEEP_IAHOME_BRIDGE_SECRET ||
    process.env.JWT_SECRET ||
    'iahome-jwt-secret-2024-production-secure-key'
  );
}

export function karakeepAccountFromIahome(userId: string, userEmail?: string | null): {
  email: string;
  name: string;
  password: string;
} {
  const normalizedId = userId.trim();
  const email = karakeepBridgeEmailForUserId(normalizedId);
  const name = karakeepBridgeDisplayName(normalizedId, userEmail);

  const password = `${createHmac('sha256', bridgeSecret())
    .update(`karakeep:${normalizedId}`)
    .digest('base64url')}Aa1!`;

  return { email, name, password };
}

function karakeepInternalBase(): string {
  return (process.env.FAVORIS_INTERNAL_URL || 'http://karakeep-web:3000').replace(
    /\/$/,
    ''
  );
}

async function karakeepAuthPost(
  path: string,
  body: Record<string, unknown>
): Promise<Response> {
  return fetch(`${karakeepInternalBase()}/api/auth${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: KARAKEEP_PUBLIC_ORIGIN,
      referer: `${KARAKEEP_PUBLIC_ORIGIN}/`,
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

function collectSetCookies(response: Response): string[] {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
  const fallback = response.headers.get('set-cookie');
  if (setCookies.length === 0 && fallback) {
    setCookies.push(fallback);
  }
  return setCookies;
}

export { fetchKarakeepSessionEmail } from '@/utils/favorisKarakeepSessionFetch';

/** Déconnecte Karakeep côté serveur (avant d’attacher un autre compte IAHome). */
export async function signOutKarakeepSession(
  cookieHeader: string | null
): Promise<string[]> {
  if (!cookieHeader || !hasKarakeepSessionCookie(cookieHeader)) return [];
  try {
    const response = await fetch(`${karakeepInternalBase()}/api/auth/sign-out`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: cookieHeader,
        origin: KARAKEEP_PUBLIC_ORIGIN,
        referer: `${KARAKEEP_PUBLIC_ORIGIN}/`,
      },
      body: '{}',
      cache: 'no-store',
    });
    return collectSetCookies(response);
  } catch {
    return [];
  }
}

/** Crée ou connecte l'utilisateur Karakeep aligné sur le compte IAHome. */
export async function ensureKarakeepSessionForIahomeUser(
  userId: string,
  userEmail?: string | null
): Promise<{ ok: boolean; setCookies: string[]; error?: string }> {
  const { email, name, password } = karakeepAccountFromIahome(userId, userEmail);

  let response = await karakeepAuthPost('/sign-in/email', { email, password });

  if (response.status === 401 || response.status === 404) {
    const signUp = await karakeepAuthPost('/sign-up/email', {
      name,
      email,
      password,
    });
    if (!signUp.ok && signUp.status !== 422) {
      const detail = await signUp.text().catch(() => '');
      return {
        ok: false,
        setCookies: [],
        error: `Inscription Karakeep impossible (${signUp.status}) ${detail.slice(0, 120)}`,
      };
    }
    response = await karakeepAuthPost('/sign-in/email', { email, password });
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    return {
      ok: false,
      setCookies: [],
      error: `Connexion Karakeep impossible (${response.status}) ${detail.slice(0, 120)}`,
    };
  }

  const setCookies = collectSetCookies(response);

  return { ok: true, setCookies };
}

export function appendKarakeepCookies(
  response: Response,
  setCookies: string[]
): void {
  for (const raw of setCookies) {
    const hostOnly = raw.replace(/;\s*Domain=[^;]*/gi, '');
    response.headers.append('Set-Cookie', hostOnly);
  }
}