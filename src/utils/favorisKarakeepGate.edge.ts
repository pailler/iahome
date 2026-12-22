/** Helpers sans module Node — utilisables depuis le middleware (Edge). */

export function hasKarakeepSessionCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return /better-auth\.session_token=/.test(cookieHeader);
}