import { NextRequest } from 'next/server';
import { GET as catchAllGet, POST, OPTIONS } from './[...path]/route';

export async function GET(request: NextRequest) {
  return catchAllGet(request, { params: Promise.resolve({ path: [] }) });
}

export { POST, OPTIONS };