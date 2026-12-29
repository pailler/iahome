import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '../../../utils/supabaseClient';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { moduleId, moduleName, userId, userEmail, moduleCost, moduleDescription } = body;

    if (!moduleId || !moduleName || !userId || !userEmail || moduleCost === undefined) {
      return NextResponse.json(
        { error: 'Paramètres requis manquants' },
        { status: 400 }
      );
    }

    console.log(`🔄 Activation module: ${moduleName} (${moduleId}) pour ${userEmail}`);

    // 1. Vérifier que l'utilisateur existe
    const { data: userProfile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('id', userId)
      .single();

    if (profileError || !userProfile) {
      console.error('❌ Utilisateur non trouvé:', userId);
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      );
    }

    // 2. Vérifier les tokens disponibles
    const { data: userTokens, error: tokensError } = await supabase
      .from('user_tokens')
      .select('tokens')
      .eq('user_id', userId)
      .single();

    if (tokensError || !userTokens) {
      // L'utilisateur n'a pas de tokens, il doit passer par les achats
      console.log('❌ Activation module: Utilisateur sans tokens:', userEmail);
      return NextResponse.json(
        { 
          error: 'Crédits insuffisants',
          currentTokens: 0,
          requiredTokens: moduleCost,
          insufficient: true,
          message: 'Vous devez acheter des tokens pour activer ce module'
        },
        { status: 400 }
      );
    }

    const currentTokens = userTokens.tokens || 0;

    // 3. Vérifier si l'utilisateur a assez de tokens
    if (currentTokens < moduleCost) {
      return NextResponse.json(
        { 
          error: 'Crédits insuffisants',
          currentTokens: currentTokens,
          requiredTokens: moduleCost,
          insufficient: true
        },
        { status: 400 }
      );
    }

    // 4. Vérifier si le module est déjà activé
    const { data: existingAccess, error: accessError } = await supabase
      .from('user_applications')
      .select('*')
      .eq('user_id', userId)
      .eq('module_id', moduleId)
      .eq('is_active', true)
      .single();

    if (!accessError && existingAccess) {
      return NextResponse.json(
        { 
          error: 'Cette appli est déjà enregistrée sur votre compte',
          alreadyActivated: true
        },
        { status: 400 }
      );
    }

    // 5. Consommer les tokens
    const newTokenCount = currentTokens - moduleCost;
    
    const { error: updateError } = await supabase
      .from('user_tokens')
      .update({ tokens: newTokenCount })
      .eq('user_id', userId);

    if (updateError) {
      console.error('Erreur lors de la mise à jour des tokens:', updateError);
      return NextResponse.json(
        { 
          error: 'Plus de crédits ? Rechargez',
          message: 'Plus de crédits ? Rechargez',
          pricingUrl: 'https://iahome.fr/pricing2'
        },
        { status: 500 }
      );
    }

    const now = new Date().toISOString();
    const { error: activationError } = await supabase
      .from('user_applications')
      .insert([{
        user_id: userId,
        module_id: moduleId,
        module_title: moduleName,
        access_level: 'premium',
        is_active: true,
        usage_count: 0,
        created_at: now,
        updated_at: now
      }]);

    if (activationError) {
      console.error('Erreur lors de l\'activation du module:', activationError);
      
      // Restaurer les tokens en cas d'erreur
      await supabase
        .from('user_tokens')
        .update({ tokens: currentTokens })
        .eq('user_id', userId);
      
      return NextResponse.json(
        { error: 'Erreur lors de l\'enregistrement de l\'accès' },
        { status: 500 }
      );
    }

    console.log(`✅ Module ${moduleName} activé avec succès pour ${userEmail}`);
    console.log(`🪙 Tokens consommés: ${moduleCost}, Restants: ${newTokenCount}`);

    // 7. Envoyer une notification à l'utilisateur
    try {
      const { EmailService } = await import('../../../utils/emailService');
      const emailService = EmailService.getInstance();
      
      await emailService.sendNotificationEmail('module_activated', userEmail, {
        user_name: userProfile.email.split('@')[0] || 'Utilisateur',
        user_email: userEmail,
        module_name: moduleName,
        module_id: moduleId,
        activation_date: new Date().toLocaleDateString('fr-FR'),
        activation_time: new Date().toLocaleTimeString('fr-FR'),
        activation_method: 'Tokens'
      });
    } catch (emailError) {
      console.error('Erreur lors de l\'envoi de la notification utilisateur:', emailError);
      // Ne pas faire échouer l'activation pour l'email
    }

    try {
      const { sendAdminResendNotifications } = await import('@/utils/adminNotificationEmail');
      await sendAdminResendNotifications('admin_module_activated', {
        user_name: userProfile.full_name || userProfile.email.split('@')[0] || 'Utilisateur',
        user_email: userEmail,
        module_name: moduleName,
        module_id: moduleId,
        activation_date: new Date().toLocaleDateString('fr-FR'),
        activation_time: new Date().toLocaleTimeString('fr-FR'),
        activation_method: 'Tokens',
      });
    } catch (emailError) {
      console.error('Erreur lors de l\'envoi de la notification admin:', emailError);
    }

    // 9. Vérifier et attribuer le bonus de 200 tokens si c'est la première activation
    let bonusApplied = false;
    let finalTokenCount = newTokenCount;
    try {
      const bonusResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/check-first-module-bonus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, userEmail })
      });

      if (bonusResponse.ok) {
        const bonusData = await bonusResponse.json();
        if (bonusData.success && bonusData.eligible) {
          bonusApplied = true;
          finalTokenCount = bonusData.newTotalTokens;
          console.log(`🎁 Bonus de 200 tokens attribué ! Total: ${finalTokenCount}`);
        }
      }
    } catch (bonusError) {
      console.error('⚠️ Erreur lors de la vérification du bonus (non bloquant):', bonusError);
    }

    return NextResponse.json({
      success: true,
      message: `Accès à ${moduleName} ouvert sur votre compte`,
      tokensConsumed: moduleCost,
      tokensRemaining: finalTokenCount,
      bonusApplied,
      bonusTokens: bonusApplied ? 200 : 0,
      moduleId,
      moduleName,
      activationDate: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Erreur ouverture d\'accès module:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erreur interne du serveur';
    return NextResponse.json(
      { 
        error: 'Erreur interne du serveur',
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    );
  }
}