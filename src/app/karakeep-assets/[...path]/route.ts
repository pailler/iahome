import { NextRequest } from 'next/server';
import { proxyKarakeepRequest } from '@/utils/karakeepProxyForward';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return proxyKarakeepRequest(request, ['_next', ...(path || [])]);
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  return proxyKarakeepRequest(request, ['_next', ...(path || [])]);
}