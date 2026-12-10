import crypto from 'crypto';
import { NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'batiprom_session';

export interface ApiSessionPayload {
  userId: string;
  email: string;
  roleId: string;
  type: 'CENTRAL' | 'CHANTIER';
  exp: number;
}

let warnedDevSecret = false;

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;

  if (process.env.NODE_ENV === 'production') {
    // En production, on refuse de signer/vérifier avec un secret absent ou trop faible.
    throw new Error('AUTH_SECRET manquant ou trop court (16 caractères minimum). Définissez-le dans les variables d’environnement.');
  }
  if (!warnedDevSecret) {
    warnedDevSecret = true;
    console.warn('[Auth] AUTH_SECRET non défini : secret de développement utilisé (jamais en production).');
  }
  return 'batiprom-dev-only-secret-not-for-production';
}

export function createSignedSessionToken(payload: Omit<ApiSessionPayload, 'exp'>, ttlHours = 12): string {
  const fullPayload: ApiSessionPayload = {
    ...payload,
    exp: Date.now() + ttlHours * 3600 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(token: string | undefined | null): ApiSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  let expectedSig: string;
  try {
    expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  } catch {
    return null;
  }
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ApiSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      let val = part.slice(idx + 1).trim();
      try {
        val = decodeURIComponent(val);
      } catch {
        /* valeur brute conservée */
      }
      result[key] = val;
    }
  });
  return result;
}

export function getSessionFromRequest(req: Request): ApiSessionPayload | null {
  const cookies = parseCookies(req.headers.get('cookie'));
  return verifySignedSessionToken(cookies[SESSION_COOKIE_NAME]);
}

export async function requireApiSession(req: Request): Promise<NextResponse | null> {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: 'Non authentifié. Veuillez vous connecter pour effectuer cette opération.' },
      { status: 401 }
    );
  }
  return null;
}

export function sessionCookieOptions(maxAgeSeconds = 12 * 3600) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds
  };
}
