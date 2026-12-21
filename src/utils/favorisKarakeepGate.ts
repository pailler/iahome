export const FAVORIS_IAHOME_GATE_COOKIE = 'favoris_iahome_gate';
export const FAVORIS_GATE_MAX_AGE_SEC = 60 * 60 * 2;

export async function validateFavorisModuleToken(token: string): Promise<boolean> {
  const base =
    process.env.IAHOME_INTERNAL_URL?.replace(/\/$/, '') || 'http://127.0.0.1:3000';
  try {
    const response = await fetch(`${base}/api/validate-internal-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, moduleId: 'favoris' }),
      cache: 'no-store',
    });
    return response.ok;
  } catch {
    return false;
  }
}