import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseAnonKey, getSupabaseServiceRoleKey } from '@/utils/supabaseConfig';
import { Resend } from 'resend';
import { applyNotificationTemplate } from '@/utils/notificationTemplate';

const supabase = createClient(
  getSupabaseUrl(),
  getSupabaseServiceRoleKey()
);

export async function GET() {
  return NextResponse.json(
    { status: 'API notification-send is working', message: 'Use POST method to send notifications' },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const { eventType, userEmail, eventData } = await request.json();

    console.log('API notification-send called with:', { eventType, userEmail, eventData });

    // Vérifier si la notification est activée
    const { data: setting, error: settingError } = await supabase
      .from('notification_settings')
      .select('*')
      .eq('event_type', eventType)
      .eq('is_enabled', true)
      .single();

    if (settingError || !setting) {
      console.log('Notification désactivée ou non trouvée:', eventType);
      return NextResponse.json(
        { success: false, message: 'Notification désactivée' },
        { status: 200 }
      );
    }

    // Vérifier la configuration Resend
    if (!process.env.RESEND_API_KEY) {
      console.error('❌ RESEND_API_KEY non configuré');
      return NextResponse.json(
        { success: false, error: 'Configuration email non disponible' },
        { status: 500 }
      );
    }

    // Instancier Resend à l'intérieur de la fonction
    const resend = new Resend(process.env.RESEND_API_KEY);

    // Formater from: "IAHome <noreply@iahome.fr>" pour Resend (requis pour domaine personnalisé)
    const rawFrom = process.env.RESEND_FROM_EMAIL || 'noreply@iahome.fr';
    const from = rawFrom.includes('<') ? rawFrom : `IAHome <${rawFrom}>`;

    const templateData =
      eventData && typeof eventData === 'object' && !Array.isArray(eventData)
        ? (eventData as Record<string, string | number | boolean | null | undefined>)
        : {};

    const emailData = {
      to: userEmail,
      subject: applyNotificationTemplate(setting.email_template_subject, templateData),
      html: applyNotificationTemplate(setting.email_template_body, templateData),
      from,
    };

    // Envoyer l'email
    const result = await resend.emails.send(emailData);

    if (result.error) {
      console.error('❌ Erreur envoi email:', result.error);
      
      // Gestion d'erreurs spécifiques
      let errorMessage = result.error.message || 'Erreur lors de l\'envoi de l\'email';
      if (result.error.message?.includes('domain')) {
        errorMessage = 'Le domaine d\'expédition n\'est pas vérifié dans Resend';
      } else if (result.error.message?.includes('unauthorized') || result.error.message?.includes('invalid')) {
        errorMessage = 'Clé API Resend invalide ou expirée';
      }
      
      // Enregistrer le log d'erreur
      try {
        await supabase
          .from('notification_logs')
          .insert({
            event_type: eventType,
            user_email: userEmail,
            event_data: eventData,
            email_sent: false,
            email_error: errorMessage
          });
      } catch (logError) {
        console.error('❌ Erreur lors de l\'enregistrement du log:', logError);
      }

      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: 500 }
      );
    }

    // Enregistrer le log de succès
    await supabase
      .from('notification_logs')
      .insert({
        event_type: eventType,
        user_email: userEmail,
        event_data: eventData,
        email_sent: true,
        email_sent_at: new Date().toISOString()
      });

    console.log('Email envoyé avec succès:', result.data?.id);
    return NextResponse.json(
      { success: true, emailId: result.data?.id },
      { status: 200 }
    );

  } catch (error) {
    console.error('Erreur API notification:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

