/**
 * Proxy Next.js 16 (ex-middleware) : toutes les routes /api/* exigent une session signée,
 * sauf connexion, déconnexion, création du 1er administrateur et health-check.
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySignedSessionToken } from '@/lib/apiAuth';

const PUBLIC_API_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/setup-admin',
  '/api/health'
]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_API_PATHS.has(pathname)) return NextResponse.next();

  const session = verifySignedSessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json(
      { error: 'Non authentifié. Veuillez vous connecter.' },
      { status: 401 }
    );
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*'
};
