import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { decodeModuleAccessToken } from '@/utils/moduleAccessJwt';
import { normalizeModuleIdForAccessJwt } from '@/utils/moduleAccessJwtNormalize';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/utils/supabaseConfig';

/** Côté serveur sans session utilisateur : service role pour user_applications (RLS). */
const supabaseAdmin = createClient(getSupabaseUrl(), getSupabaseServiceRoleKey());

// Fonction helper pour obtenir les en-têtes CORS
function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigins = [
    'https://apprendre-autrement.iahome.fr',
    'https://reveil-intelligent.iahome.fr',
    'https://vote.iahome.fr',
    'https://musetalk.iahome.fr',
    'https://photo-vivante.iahome.fr',
    'https://iahome.fr',
    'https://favoris.iahome.fr',
    'https://www.favoris.iahome.fr',
    'https://metube.iahome.fr',
    'https://www.metube.iahome.fr',
    'https://psitransfer.iahome.fr',
    'http://localhost:9001',
    'http://localhost:7890',
    'http://localhost:7891',
    'http://127.0.0.1:7891',
    'http://localhost:3000',
    'http://localhost:7886',
    'http://127.0.0.1:7886',
    'http://localhost:7887',
    'http://127.0.0.1:7887',
  ];

  // Normaliser l'origine (enlever le slash final si présent)
  const normalizedOrigin = origin ? origin.replace(/\/$/, '') : null;

  // Déterminer l'origine à autoriser
  // IMPORTANT: Pour CORS, si on utilise des origines spécifiques, on doit retourner exactement l'origine demandée
  let allowOrigin = '*';
  if (normalizedOrigin) {
    if (allowedOrigins.includes(normalizedOrigin)) {
      allowOrigin = normalizedOrigin;
    } else {
      // Pour les autres origines, autoriser quand même (développement)
      allowOrigin = normalizedOrigin;
    }
  }

  const headers: Record<string, string> = {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Origin, X-Requested-With',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false',
  };

  // Ajouter Vary seulement si on utilise des origines spécifiques
  if (allowOrigin !== '*') {
    headers['Vary'] = 'Origin';
  }

  return headers;
}

// Gérer les requêtes OPTIONS (preflight)
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin') || request.headers.get('Origin') || '*';
  console.log(`🔍 OPTIONS preflight depuis: ${origin}`);
  
  const corsHeaders = getCorsHeaders(origin);
  
  console.log(`✅ OPTIONS: En-têtes CORS configurés - Origin: ${origin}`);
  return new NextResponse(null, { 
    status: 204,
    headers: corsHeaders
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin') || request.headers.get('Origin');
  console.log(`🔍 POST validation token depuis: ${origin}`);
  const corsHeaders = getCorsHeaders(origin);
  
  try {
    const { token, moduleId } = await request.json();
    
    if (!token || !moduleId) {
      return NextResponse.json(
        { error: 'Token et moduleId requis' },
        { 
          status: 400,
          headers: corsHeaders
        }
      );
    }

    console.log(`🔍 Validation token pour module ${moduleId}`);

    const tokenPayload = decodeModuleAccessToken(token);
    if (!tokenPayload) {
      console.error('❌ Erreur décodage token (JWT et Base64 échoués)');
      return NextResponse.json(
        { error: 'Token invalide - format non reconnu' },
        {
          status: 401,
          headers: corsHeaders,
        }
      );
    }

    // Pas de rejet sur date d’expiration : l’accès est binaire (token valide + droits module).

    // Vérifier que le moduleId correspond
    if (tokenPayload.moduleId !== normalizeModuleIdForAccessJwt(moduleId)) {
      return NextResponse.json(
        { error: 'Token invalide pour ce module' },
        { 
          status: 401,
          headers: corsHeaders
        }
      );
    }

    // Extraire userId (peut être userId ou user_id selon le format du token)
    const userId = tokenPayload.userId || tokenPayload.user_id;
    const userEmail = tokenPayload.userEmail || tokenPayload.user_email || tokenPayload.email;

    if (!userId) {
      return NextResponse.json(
        { error: 'Token invalide: userId manquant' },
        { 
          status: 401,
          headers: corsHeaders
        }
      );
    }

    // Vérifier l'accès au module dans user_applications (admin : pas de session navigateur)
    console.log(`🔍 Vérification accès pour userId: ${userId}, moduleId: ${moduleId}`);
    const { data: row, error: rowError } = await supabaseAdmin
      .from('user_applications')
      .select('*')
      .eq('user_id', userId)
      .eq('module_id', moduleId)
      .maybeSingle();

    if (rowError) {
      console.error('❌ Erreur Supabase:', rowError);
    }

    if (!row) {
      console.error('❌ Aucune ligne user_applications pour ce module');
      return NextResponse.json(
        {
          error: 'Accès non autorisé. Ouvrez cette appli depuis votre compte avec vos crédits.',
          details: 'Aucun accès trouvé',
        },
        {
          status: 403,
          headers: corsHeaders,
        }
      );
    }

    let access = row;
    if (!row.is_active) {
      const now = new Date().toISOString();
      await supabaseAdmin
        .from('user_applications')
        .update({ is_active: true, updated_at: now })
        .eq('id', row.id);
      access = { ...row, is_active: true };
    }

    console.log('✅ Accès trouvé:', access.id);

    console.log(`✅ Token validé pour ${moduleId}, utilisateur: ${userEmail || userId}`);

    return NextResponse.json({
      success: true,
      userId: userId,
      userEmail: userEmail,
      moduleId: moduleId,
      accessId: access.id
    }, {
      headers: corsHeaders
    });

  } catch (error) {
    console.error('❌ Erreur validation token interne:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { 
        status: 500,
        headers: corsHeaders
      }
    );
  }
}
