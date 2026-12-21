import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { decodeModuleAccessToken } from '@/utils/moduleAccessJwt';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/utils/supabaseConfig';
import {
  loadFavorisUserData,
  saveFavorisUserData,
} from '@/lib/favorisUserDataStore';

const supabaseAdmin = createClient(
  getSupabaseUrl(),
  getSupabaseServiceRoleKey()
);
const MODULE_ID = 'favoris';

function extractBearer(request: NextRequest): string | null {
  const authorization =
    request.headers.get('authorization') ??
    request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  return authorization.slice(7).trim();
}

async function assertFavorisAccess(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('user_applications')
    .select('id')
    .eq('user_id', userId)
    .eq('module_id', MODULE_ID)
    .maybeSingle();

  if (error) {
    console.error('[favoris-sync] access lookup:', error.message);
  }
  return Boolean(data);
}

async function authenticate(request: NextRequest) {
  const token = extractBearer(request);
  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Token requis' },
        { status: 401 }
      ),
    };
  }

  const decoded = decodeModuleAccessToken(token);
  if (!decoded || decoded.moduleId !== MODULE_ID || !decoded.userId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      ),
    };
  }

  if (!(await assertFavorisAccess(decoded.userId))) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Acces non autorise' },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, userId: decoded.userId };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const data = await loadFavorisUserData(auth.userId);
  if (!data) {
    return NextResponse.json({
      board: null,
      chatHistory: [],
      updatedAt: null,
      isExample: true,
    });
  }

  return NextResponse.json({
    board: data.board,
    chatHistory: data.chatHistory,
    updatedAt: data.updatedAt,
  });
}

export async function POST(request: NextRequest) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Corps JSON invalide' },
      { status: 400 }
    );
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: 'Corps JSON invalide' },
      { status: 400 }
    );
  }

  const payload = body as {
    board?: unknown;
    chatHistory?: unknown[];
  };

  if (
    payload.board !== null &&
    payload.board !== undefined &&
    typeof payload.board !== 'object'
  ) {
    return NextResponse.json(
      { error: 'Tableau Favoris invalide' },
      { status: 400 }
    );
  }

  const saved = await saveFavorisUserData(auth.userId, {
    board: payload.board ?? null,
    chatHistory: Array.isArray(payload.chatHistory)
      ? payload.chatHistory
      : [],
  });

  if (!saved.ok) {
    return NextResponse.json(
      { error: 'Erreur enregistrement Favoris', details: saved.error },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    updatedAt: new Date().toISOString(),
  });
}
