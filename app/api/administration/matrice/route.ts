import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin } from '@/lib/serverAuth';
import { getSessionFromRequest } from '@/lib/apiAuth';

interface RolePermissionRow {
  role_id: string;
  permission_id: string;
}

function isValidMatrix(v: unknown): v is RolePermissionRow[] {
  return (
    Array.isArray(v) &&
    v.length < 5000 &&
    v.every(
      x =>
        x &&
        typeof x === 'object' &&
        typeof (x as RolePermissionRow).role_id === 'string' &&
        typeof (x as RolePermissionRow).permission_id === 'string'
    )
  );
}

/** Matrice RBAC partagée par tous les navigateurs (null si jamais personnalisée). */
export async function GET(req: Request) {
  if (!getSessionFromRequest(req)) {
    return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from('rbac_matrix')
    .select('matrix')
    .eq('id', 1)
    .maybeSingle();
  if (error) return NextResponse.json({ matrix: null, warning: error.message });
  return NextResponse.json({ matrix: data?.matrix ?? null });
}

export async function PUT(req: Request) {
  const auth = await requireAdmin(req);
  if ('error' in auth) return auth.error;

  const body = (await req.json().catch(() => null)) as { matrix?: unknown } | null;
  if (!body || !isValidMatrix(body.matrix)) {
    return NextResponse.json({ error: 'Matrice invalide.' }, { status: 400 });
  }
  const { error } = await supabaseAdmin
    .from('rbac_matrix')
    .upsert({ id: 1, matrix: body.matrix, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) {
    return NextResponse.json(
      { error: `Enregistrement impossible : ${error.message}. Table rbac_matrix absente ? Exécutez prisma/MIGRATION_AUTH_CREDENTIALS.sql.` },
      { status: 500 }
    );
  }
  return NextResponse.json({ success: true });
}
