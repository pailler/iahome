export type NotificationTemplateValue = string | number | boolean | null | undefined;

/** Remplace les placeholders `{{key}}` dans un sujet ou corps d’email. */
export function applyNotificationTemplate(
  template: string,
  templateData: Record<string, NotificationTemplateValue>
): string {
  let result = template;
  for (const [key, value] of Object.entries(templateData)) {
    const replacement = value == null ? '' : String(value);
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), replacement);
  }
  return result;
}