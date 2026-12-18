import { NextRequest, NextResponse } from 'next/server';

import {
  HOMEASSISTANT_INTERNAL_URL,
  rewriteHomeAssistantHtml,
} from '@/utils/homeassistantProxy';

export async function GET(request: NextRequest) {
  const upstream = `${HOMEASSISTANT_INTERNAL_URL.replace(/\/$/, '')}${request.nextUrl.search}`;
  const isEmbed = request.headers.get('x-homeassistant-embed') === '1';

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
    if (isEmbed && contentType.includes('text/html')) {
      const html = await response.text();
      return new NextResponse(rewriteHomeAssistantHtml(html), {
        status: response.status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Proxy-By': 'IAHome-HomeAssistant-Proxy',
        },
      });
    }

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