/** Helpers sans module Node — utilisables depuis le middleware (Edge). */

/** Better Auth peut préfixer les cookies en HTTPS (__Secure- / __Host-). */
export function hasKarakeepSessionCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return /(?:^|;\s*)(?:__Secure-|__Host-)?better-auth\.session_token=/i.test(
    cookieHeader
  );
}