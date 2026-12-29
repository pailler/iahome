import { EmailService } from '@/utils/emailService';
import { getAdminSignupNotificationRecipients } from '@/utils/adminEmails';

type TemplateValue = string | number | boolean | null | undefined;

/**
 * Envoie un email Resend (template Supabase) à tous les administrateurs IAHome.
 */
export async function sendAdminResendNotifications(
  eventType: string,
  templateData: Record<string, TemplateValue>
): Promise<void> {
  const emailService = EmailService.getInstance();
  if (!emailService.isServiceConfigured()) {
    console.warn(`📧 Resend indisponible — notification admin ignorée (${eventType})`);
    return;
  }

  const recipients = getAdminSignupNotificationRecipients();
  await Promise.all(
    recipients.map((adminEmail) =>
      emailService.sendNotificationEmail(eventType, adminEmail, templateData)
    )
  );
}