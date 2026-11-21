import { NextRequest, NextResponse } from 'next/server';

const HOMEASSISTANT_INTERNAL =
  process.env.HOMEASSISTANT_INTERNAL_URL || 'http://host.docker.internal:8123';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await params;
  const segments = (path ?? []).map((s) => encodeURIComponent(s)).join('/');
  const search = request.nextUrl.search;
  const targetUrl = `${HOMEASSISTANT_INTERNAL}/${segments}${search}`;

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: { 'User-Agent': 'IAHome-HomeAssistant-Proxy/1.0' },
    });

    if (!upstream.ok) {
      return new NextResponse('Not found', { status: upstream.status });
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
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