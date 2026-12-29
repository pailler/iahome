/**
 * Liste des emails administrateurs (partagée client/serveur, sans dépendance Supabase).
 * Utilisée pour : callback OAuth, useCustomAuth, sessionDurationCheck, Header, etc.
 */
export const ADMIN_EMAILS: string[] = [
  'formateur_tic@hotmail.com',
  'regispailler@gmail.com',
];

/** Destinataire par défaut des alertes Resend (inscription, utilisation appli, etc.). */
export const DEFAULT_RESEND_ADMIN_EMAIL = 'formateur_tic@hotmail.com';

export function isAdminEmail(email: string | undefined | null): boolean {
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase().trim());
}

/**
 * Destinataires des alertes admin Resend (inscription, appli, etc.).
 * Surcharge : ADMIN_SIGNUP_NOTIFICATION_EMAILS ou ADMIN_RESEND_NOTIFICATION_EMAILS (liste , ou ;).
 */
export function getAdminSignupNotificationRecipients(): string[] {
  const raw =
    process.env.ADMIN_RESEND_NOTIFICATION_EMAILS?.trim() ||
    process.env.ADMIN_SIGNUP_NOTIFICATION_EMAILS?.trim();
  if (raw) {
    return raw
      .split(/[,;]/)
      .map((e) => e.trim())
      .filter(Boolean);
  }
  return [DEFAULT_RESEND_ADMIN_EMAIL];
}
