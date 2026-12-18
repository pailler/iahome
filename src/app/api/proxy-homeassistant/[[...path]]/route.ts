import { NextRequest, NextResponse } from 'next/server';

import {
  HOMEASSISTANT_INTERNAL_URL,
  rewriteHomeAssistantHtml,
  rewriteHomeAssistantJs,
} from '@/utils/homeassistantProxy';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await params;
  const pathSegments = path ?? [];
  const segments = pathSegments.map((s) => encodeURIComponent(s)).join('/');
  const search = request.nextUrl.search;
  const targetUrl = `${HOMEASSISTANT_INTERNAL_URL.replace(/\/$/, '')}/${segments}${search}`;
  const isEmbed = request.headers.get('x-homeassistant-embed') === '1';

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: { 'User-Agent': 'IAHome-HomeAssistant-Proxy/1.0' },
    });

    if (!upstream.ok) {
      return new NextResponse('Not found', { status: upstream.status });
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';

    if (isEmbed && contentType.includes('text/html')) {
      const html = await upstream.text();
      return new NextResponse(rewriteHomeAssistantHtml(html), {
        status: upstream.status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Proxy-By': 'IAHome-HomeAssistant-Proxy',
        },
      });
    }

    const isJs =
      contentType.includes('javascript') ||
      pathSegments.some((s) => s.endsWith('.js'));
    if (isEmbed && isJs) {
      const js = await upstream.text();
      return new NextResponse(rewriteHomeAssistantJs(js), {
        status: upstream.status,
        headers: {
          'Content-Type': contentType || 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Proxy-By': 'IAHome-HomeAssistant-Proxy',
        },
      });
    }

    const body = upstream.body ?? (await upstream.arrayBuffer());

    return new NextResponse(body as BodyInit, {
      status: upstream.status,
      headers: {
        'Content-Type': contentType,
        'Cache-Control':
          contentType.startsWith('text/') || contentType.includes('javascript')
            ? 'no-cache'
            : 'public, max-age=3600',
        'X-Proxy-By': 'IAHome-HomeAssistant-Proxy',
      },
    });
  } catch {
    return new NextResponse('Erreur interne du proxy Home Assistant', { status: 502 });
  }
}