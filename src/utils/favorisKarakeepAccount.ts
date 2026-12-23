/**
 * Compte Karakeep dérivé d’un utilisateur IAHome (partagé Edge + Node).
 * L’email est toujours déterministe à partir du userId — pas l’email de connexion IAHome.
 */

export function karakeepBridgeEmailForUserId(userId: string): string {
  const normalizedId = userId.trim();
  const local = normalizedId.replace(/[^a-zA-Z0-9-]/g, '') || 'user';
  return `user-${local}@users.iahome.fr`.toLowerCase();
}

export function karakeepBridgeDisplayName(
  userId: string,
  userEmail?: string | null
): string {
  if (userEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail.trim())) {
    const localPart = userEmail.trim().split('@')[0] || '';
    if (localPart.length >= 2) {
      return localPart.charAt(0).toUpperCase() + localPart.slice(1);
    }
  }
  const fallback = karakeepBridgeEmailForUserId(userId).split('@')[0] || 'Utilisateur';
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}