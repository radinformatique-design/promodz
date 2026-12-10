/**
 * Helpers d'authentification côté serveur (API routes) : lecture de l'utilisateur
 * réel en base, contrôle administrateur, nettoyage des champs sensibles.
 */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getSessionFromRequest, type ApiSessionPayload } from '@/lib/apiAuth';
import { ROLE_CODE_TO_UUID } from '@/data/systemConstants';

const ADMIN_ROLE_IDS = new Set<string>([
  ROLE_CODE_TO_UUID.ADMINISTRATEUR,
  'role-admin'
]);

export interface DbUserRow {
  id: string;
  email: string;
  role_id: string;
  type: 'CENTRAL' | 'CHANTIER';
  statut?: string;
  [key: string]: unknown;
}

export interface CredentialRow {
  user_id: string;
  password_hash: string;
  must_change_password: boolean;
  failed_attempts: number;
  locked_until: string | null;
}

export const SENSITIVE_USER_FIELDS = ['password_hash', 'password', 'failed_attempts', 'locked_until'];

export function stripSensitive<T extends Record<string, unknown>>(row: T): T {
  const copy: Record<string, unknown> = { ...row };
  for (const f of SENSITIVE_USER_FIELDS) delete copy[f];
  return copy as T;
}

export async function getUserFromSession(session: ApiSessionPayload): Promise<DbUserRow | null> {
  const { data } = await supabaseAdmin
    .from('utilisateurs')
    .select('*')
    .eq('id', session.userId)
    .maybeSingle();
  return (data as DbUserRow) || null;
}

export function isAdminRole(roleId: string | undefined | null): boolean {
  return !!roleId && ADMIN_ROLE_IDS.has(roleId);
}

/** Exige une session valide ET un compte actif avec le rôle Administrateur (vérifié en base). */
export async function requireAdmin(
  req: Request
): Promise<{ error: NextResponse } | { user: DbUserRow; session: ApiSessionPayload }> {
  const session = getSessionFromRequest(req);
  if (!session) {
    return { error: NextResponse.json({ error: 'Non authentifié.' }, { status: 401 }) };
  }
  const user = await getUserFromSession(session);
  if (!user || (user.statut && user.statut !== 'ACTIF')) {
    return { error: NextResponse.json({ error: 'Compte inactif.' }, { status: 403 }) };
  }
  if (!isAdminRole(user.role_id)) {
    return { error: NextResponse.json({ error: 'Réservé aux administrateurs.' }, { status: 403 }) };
  }
  return { user, session };
}

export async function getCredentials(userId: string): Promise<CredentialRow | null> {
  const { data } = await supabaseAdmin
    .from('user_credentials')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return (data as CredentialRow) || null;
}

export async function setCredentials(
  userId: string,
  passwordHash: string,
  mustChangePassword: boolean
): Promise<string | null> {
  const { error } = await supabaseAdmin.from('user_credentials').upsert(
    {
      user_id: userId,
      password_hash: passwordHash,
      must_change_password: mustChangePassword,
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );
  return error ? error.message : null;
}
