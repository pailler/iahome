import { NextRequest, NextResponse } from 'next/server';

async function forward(request: NextRequest) {
  const baseUrl = (
    process.env.FAVORIS_INTERNAL_URL || 'http://127.0.0.1:3004'
  ).replace(/\/$/, '');
  const upstreamUrl = new URL(request.url);
  const targetUrl = new URL('/', baseUrl);
  targetUrl.search = upstreamUrl.search;

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method)
      ? undefined
      : await request.arrayBuffer(),
    redirect: 'manual',
  });

  const outHeaders = new Headers();
  response.headers.forEach((value, key) => {
    if (!['x-frame-options', 'content-security-policy'].includes(key.toLowerCase())) {
      outHeaders.append(key, value);
    }
  });
  outHeaders.set('X-Proxy-By', 'IAHome-Favoris-Proxy');

  return new NextResponse(response.body, {
    status: response.status,
    headers: outHeaders,
  });
}

export async function GET(request: NextRequest) {
  return forward(request);
}

export async function POST(request: NextRequest) {
  return forward(request);
}

export async function PUT(request: NextRequest) {
  return forward(request);
}

export async function PATCH(request: NextRequest) {
  return forward(request);
}

export async function DELETE(request: NextRequest) {
  return forward(request);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
