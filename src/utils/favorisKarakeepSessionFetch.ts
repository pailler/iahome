import { hasKarakeepSessionCookie } from '@/utils/favorisKarakeepGate.edge';

const KARAKEEP_PUBLIC_ORIGIN = 'https://favoris.iahome.fr';

function karakeepInternalBase(): string {
  return (process.env.FAVORIS_INTERNAL_URL || 'http://karakeep-web:3000').replace(
    /\/$/,
    ''
  );
}

/** Session Better Auth Karakeep (fetch interne, utilisable depuis middleware Edge). */
export async function fetchKarakeepSessionEmail(
  cookieHeader: string | null
): Promise<string | null> {
  if (!cookieHeader || !hasKarakeepSessionCookie(cookieHeader)) return null;
  try {
    const response = await fetch(`${karakeepInternalBase()}/api/auth/get-session`, {
      method: 'GET',
      headers: {
        cookie: cookieHeader,
        origin: KARAKEEP_PUBLIC_ORIGIN,
        referer: `${KARAKEEP_PUBLIC_ORIGIN}/`,
      },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { user?: { email?: string } };
    const email = data?.user?.email;
    if (typeof email !== 'string' || !email) return null;
    return email.trim().toLowerCase();
  } catch {
    return null;
  }
}