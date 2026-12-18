import { NextRequest, NextResponse } from 'next/server';

const QRCODES_INTERNAL_URL =
  process.env.QRCODES_INTERNAL_URL || 'http://qrcodes-iahome:7006';

export async function GET(request: NextRequest) {
  const upstream = `${QRCODES_INTERNAL_URL.replace(/\/$/, '')}${request.nextUrl.search}`;
  try {
    const response = await fetch(upstream, {
      headers: { 'User-Agent': 'IAHome-QRCodes-Proxy/1.0' },
    });
    const contentType = response.headers.get('content-type') || 'text/html; charset=utf-8';
    const body = await response.arrayBuffer();
    return new NextResponse(body, {
      status: response.status,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': contentType.includes('html') ? 'no-cache' : 'public, max-age=3600',
        'X-Proxy-By': 'IAHome-QRCodes-Proxy',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Service QR Codes indisponible' }, { status: 502 });
  }
}
