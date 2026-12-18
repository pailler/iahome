import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseServiceRoleKey } from '@/utils/supabaseConfig';
import { getRequestUserId } from '@/utils/qrRequestAuth';

export async function GET(request: NextRequest) {
  try {
    const admin = createClient(getSupabaseUrl(), getSupabaseServiceRoleKey());
    let userId: string | null = null;

    const authorization = request.headers.get('authorization');
    if (authorization?.startsWith('Bearer ')) {
      const supabaseToken = authorization.slice(7);
      const { data, error } = await admin.auth.getUser(supabaseToken);
      if (!error && data?.user) {
        userId = data.user.id;
      }
    }

    if (!userId) {
      userId = getRequestUserId(request);
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Authentification requise' },
        { status: 401 }
      );
    }

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
    if (userError) {
      return NextResponse.json(
        { success: false, error: 'Utilisateur introuvable' },
        { status: 404 }
      );
    }

    const metadata = (userData?.user?.user_metadata || {}) as Record<string, unknown>;
    const qrIds = Array.isArray(metadata.qr_codes)
      ? (metadata.qr_codes as string[]).filter((id) => typeof id === 'string' && id.length > 0)
      : [];

    if (qrIds.length === 0) {
      return NextResponse.json({ success: true, qr_codes: [] });
    }

    const { data: rows, error } = await admin
      .from('dynamic_qr_codes')
      .select('qr_id,name,url,qr_url,management_token,scans,created_at,updated_at,last_scan,is_active')
      .in('qr_id', qrIds)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json(
        { success: false, error: 'Erreur lors de la récupération des QR codes' },
        { status: 500 }
      );
    }

    const qrCodes = (rows || []).map((row) => ({
      ...row,
      management_url: `https://qrcodes.iahome.fr/manage/${row.qr_id}?token=${encodeURIComponent(row.management_token)}`,
    }));

    return NextResponse.json({ success: true, qr_codes: qrCodes });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Erreur interne' },
      { status: 500 }
    );
  }
}
