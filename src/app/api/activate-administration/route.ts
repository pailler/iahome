import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseServiceRoleKey } from '@/utils/supabaseConfig';
import { issueModuleAccessJwtWithDebit } from '@/utils/moduleAccessJwtIssue';
import { NextResponse } from 'next/server';

const supabaseAdmin = createClient(
  getSupabaseUrl(),
  getSupabaseServiceRoleKey()
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, email, userEmail } = body;
    
    console.log('🔄 Activation Administration - userId:', userId);
    
    if (!userId) {
      console.error('❌ Paramètre manquant - userId:', userId);
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }
    
    let resolvedEmail = userEmail || email || '';
    if (!resolvedEmail) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('email')
        .eq('id', userId)
        .maybeSingle();
      resolvedEmail = profile?.email || '';
    }
    if (!resolvedEmail) {
      resolvedEmail = 'utilisateur@iahome.fr';
    }

    const issued = await issueModuleAccessJwtWithDebit({
      userId,
      userEmail: resolvedEmail,
      moduleId: 'administration',
    });

    if (!issued.ok || 'error' in issued) {
      if (!('error' in issued)) {
        return NextResponse.json({
          success: false,
          error: 'Erreur lors de la génération du jeton',
        }, { status: 500 });
      }
      return NextResponse.json({
        success: false,
        error: issued.error,
        code: issued.code,
      }, { status: issued.code === 'BAD_INPUT' ? 400 : 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Accès Administration ouvert sur le compte',
      token: issued.token,
      tokensRemaining: issued.tokensRemaining,
      moduleId: issued.normalizedModuleId,
      cost: issued.moduleCost,
    });

  } catch (error) {
    console.error('❌ Erreur activation Administration:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error('❌ Détails de l\'erreur:', { message: errorMessage, stack: errorStack });
    
    return NextResponse.json({
      success: false,
      error: 'Erreur lors de l\'ouverture d\'accès Administration',
      details: errorMessage
    }, { status: 500 });
  }
}

