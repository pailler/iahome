import { NextRequest, NextResponse } from 'next/server';

async function forward(request: NextRequest) {
  const authorization = request.headers.get('authorization');
  if (!authorization) {
    return NextResponse.json({ error: 'Token requis' }, { status: 401 });
  }

  const body =
    request.method === 'POST'
      ? await request.text()
      : undefined;

  const response = await fetch(
    `${process.env.IAHOME_INTERNAL_URL || 'http://iahome-app:3000'}/api/favoris-sync`,
    {
      method: request.method,
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
      },
      body,
      cache: 'no-store',
    }
  );

  const data = await response.text();
  return new NextResponse(data, {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function GET(request: NextRequest) {
  return forward(request);
}

export async function POST(request: NextRequest) {
  return forward(request);
}
