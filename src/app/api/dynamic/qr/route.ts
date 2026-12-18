import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseServiceRoleKey } from '@/utils/supabaseConfig';
import { getRequestUserId } from '@/utils/qrRequestAuth';

// Fonction pour obtenir l'origine autorisée
function getAllowedOrigin(origin: string | null): string {
  const allowedOrigins = [
    'https://qrcodes.iahome.fr',
    'https://www.qrcodes.iahome.fr',
    'https://iahome.fr',
    'https://www.iahome.fr',
    'http://localhost:7006',
    'http://localhost:3000',
  ];
  
  if (origin && allowedOrigins.includes(origin)) {
    return origin;
  }
  
  // Par défaut, autoriser qrcodes.iahome.fr
  return 'https://qrcodes.iahome.fr';
}

// Gérer les requêtes OPTIONS (preflight)
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowedOrigin = getAllowedOrigin(origin);
  
  const response = new NextResponse(null, {
    status: 200,
  });
  
  // Définir les en-têtes CORS explicitement
  response.headers.set('Access-Control-Allow-Origin', allowedOrigin);
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set('Access-Control-Max-Age', '86400');
  
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get('origin');
    const allowedOrigin = getAllowedOrigin(origin);
    
    const body = await request.json();
    
    
    // Identifier l'utilisateur : Authorization Bearer (auth custom: access_token en localStorage) OU cookies.
    const userId: string | null = await getRequestUserId(request);
    if (!userId) {
      const response = NextResponse.json(
        { success: false, error: 'Accès QR Codes requis. Ouvrez l’application depuis votre compte IAHome.' },
        { status: 401 }
      );
      response.headers.set('Access-Control-Allow-Origin', allowedOrigin);
      response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
      return response;
    }
    
    // Rediriger vers le service Python
    const pythonServiceUrl = process.env.NODE_ENV === 'production'
      ? (process.env.QRCODES_INTERNAL_URL || 'http://qrcodes-iahome:7006')
      : 'http://localhost:7006';
    
    const pythonResponse = await fetch(`${pythonServiceUrl}/api/dynamic/qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    });
    
    if (!pythonResponse.ok) {
      const errorText = await pythonResponse.text();
      console.error('❌ Erreur service Python:', errorText);
      throw new Error(`Service Python error: ${pythonResponse.status}`);
    }
    
    const result = await pythonResponse.json();
    
    // Adapter l'URL de redirection pour utiliser le domaine correct
    if (result.redirect_url) {
      result.redirect_url = result.redirect_url.replace('http://localhost:7006', 'https://qrcodes.iahome.fr');
      result.redirect_url = result.redirect_url.replace('/redirect/', '/r/');
    }
    if (result.management_url && result.qr_id && result.management_token) {
      result.management_url = `https://iahome.fr/qrcodes/manage/${result.qr_id}?token=${encodeURIComponent(result.management_token)}`;
    }

    // Lier le QR code au compte de l'utilisateur connecté (user_metadata.qr_codes)
    // → permet de lister/modifier ses QR codes sans recoller l'ID et le token.
    if (userId && result && result.success && result.qr_id) {
      try {
        const admin = createClient(getSupabaseUrl(), getSupabaseServiceRoleKey());
        const { data: userData } = await admin.auth.admin.getUserById(userId);
        const meta = (userData?.user?.user_metadata || {}) as Record<string, unknown>;
        const list: string[] = Array.isArray(meta.qr_codes) ? (meta.qr_codes as string[]) : [];
        if (!list.includes(result.qr_id)) {
          list.push(result.qr_id);
          await admin.auth.admin.updateUserById(userId, {
            user_metadata: { ...meta, qr_codes: list },
          });
        }
      } catch (linkError) {
        console.warn('⚠️ QR: impossible de lier le QR code au compte (non bloquant):', linkError);
      }
    }
    
    // Incrémenter l'utilisation si l'utilisateur est authentifié
    let shouldResetWorkflow = false;
    if (userId && result.success) {
      try {
        const incrementResponse = await fetch(`${request.nextUrl.origin}/api/increment-qrcodes-access`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId })
        });
        
        if (incrementResponse.ok) {
          const incrementResult = await incrementResponse.json();
          if (incrementResult.shouldResetWorkflow) {
            shouldResetWorkflow = true;
          }
        }
      } catch (incrementError) {
        console.warn('⚠️ QR Dynamic: Erreur lors de l\'incrémentation (non bloquant):', incrementError);
      }
    }
    
    // Ajouter le flag de réinitialisation du workflow
    result.shouldResetWorkflow = shouldResetWorkflow;
    
    // Retourner avec les en-têtes CORS
    const nextResponse = NextResponse.json(result);
    
    // Définir les en-têtes CORS explicitement pour éviter qu'ils soient écrasés
    nextResponse.headers.set('Access-Control-Allow-Origin', allowedOrigin);
    nextResponse.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    nextResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    nextResponse.headers.set('Access-Control-Allow-Credentials', 'true');
    
    return nextResponse;
    
  } catch (error) {
    console.error('❌ Erreur QR Dynamic:', error);
    const origin = request.headers.get('origin');
    const allowedOrigin = getAllowedOrigin(origin);
    
    const errorResponse = NextResponse.json(
      { error: 'Erreur interne du serveur', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
    
    // Définir les en-têtes CORS explicitement pour éviter qu'ils soient écrasés
    errorResponse.headers.set('Access-Control-Allow-Origin', allowedOrigin);
    errorResponse.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    errorResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    errorResponse.headers.set('Access-Control-Allow-Credentials', 'true');
    
    return errorResponse;
  }
}
