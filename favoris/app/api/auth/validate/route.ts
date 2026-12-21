import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}) as { token?: string });
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token) {
    return NextResponse.json({ error: 'Token requis' }, { status: 400 });
  }

  const response = await fetch(
    `${process.env.IAHOME_INTERNAL_URL || 'http://iahome-app:3000'}/api/validate-internal-token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, moduleId: 'favoris' }),
      cache: 'no-store',
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return NextResponse.json(
      { error: (data as { error?: string }).error || 'Accès refusé' },
      { status: response.status }
    );
  }

  return NextResponse.json(data);
}
