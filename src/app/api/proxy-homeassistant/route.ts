import { NextRequest, NextResponse } from 'next/server';

const HOMEASSISTANT_INTERNAL =
  process.env.HOMEASSISTANT_INTERNAL_URL || 'http://host.docker.internal:8123';

export async function GET(request: NextRequest) {
  const upstream = `${HOMEASSISTANT_INTERNAL.replace(/\/$/, '')}${request.nextUrl.search}`;

  try {
    const response = await fetch(upstream, {
      method: 'GET',
      headers: {
        'User-Agent': 'IAHome-HomeAssistant-Proxy/1.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });

    const contentType = response.headers.get('content-type') || 'text/html; charset=utf-8';
    const body = await response.arrayBuffer();

    return new NextResponse(body, {
      status: response.status,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': contentType.includes('html') ? 'no-cache' : 'public, max-age=3600',
        'X-Proxy-By': 'IAHome-HomeAssistant-Proxy',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Service Home Assistant (ressources) injoignable' }, { status: 502 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}