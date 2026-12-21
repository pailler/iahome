import { NextRequest, NextResponse } from 'next/server';

async function forward(
  request: NextRequest,
  pathSegments: string[]
) {
  const baseUrl = (
    process.env.FAVORIS_INTERNAL_URL || 'http://127.0.0.1:3004'
  ).replace(/\/$/, '');
  const incomingUrl = new URL(request.url);
  const path = pathSegments
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const targetUrl = new URL(`/api/${path}`, baseUrl);
  targetUrl.search = incomingUrl.search;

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
    if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
      outHeaders.append(key, value);
    }
  });

  return new NextResponse(response.body, {
    status: response.status,
    headers: outHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return forward(request, path || []);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
