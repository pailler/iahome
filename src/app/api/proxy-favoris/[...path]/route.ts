import { NextRequest } from 'next/server';
import { proxyKarakeepRequest } from '@/utils/karakeepProxyForward';

/** Segments internes `kassets/*` → `/_next/*` vers Karakeep. */
function toKarakeepPathSegments(pathSegments: string[]): string[] {
  if (pathSegments[0] === 'kassets') {
    return ['_next', ...pathSegments.slice(1)];
  }
  return pathSegments;
}

async function forward(request: NextRequest, pathSegments: string[]) {
  return proxyKarakeepRequest(request, toKarakeepPathSegments(pathSegments));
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
  return new Response(null, { status: 204 });
}