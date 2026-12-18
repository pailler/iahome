import jwt, { type JwtPayload } from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'iahome-jwt-secret-2024-production-secure-key';

export function getRequestUserId(request: Request): string | null {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;

  try {
    const payload = jwt.verify(authorization.slice(7), JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (typeof payload === 'string') return null;

    const claims = payload as JwtPayload & { userId?: unknown; moduleId?: unknown };
    if (claims.moduleId !== 'qrcodes' || typeof claims.userId !== 'string') return null;

    return claims.userId;
  } catch {
    return null;
  }
}