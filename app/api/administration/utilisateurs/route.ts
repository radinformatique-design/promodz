import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateTempPassword, hashPassword, validatePasswordPolicy } from '@/lib/password';
import { requireAdmin, setCredentials, stripSensitive } from '@/lib/serverAuth';
import { getSessionFromRequest } from '@/lib/apiAuth';

// Colonnes modifiables par l'API (liste blanche : jamais de hash ni de champs système)
const ALLOWED_FIELDS = [
  'entreprise_id', 'nom', 'prenom', 'email', 'telephone', 'poste', 'type',
  'role_id', 'statut', 'photo_url', 'chantiers_assignes'
];

function pickAllowed(body: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const k of ALLOWED_FIELDS) if (k in body) out[k] = body[k];
  if (typeof out.email === 'string') out.email = out.email.trim().toLowerCase();
  return out;
}

function isUUID(str: any): boolean {
  return typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

export async function GET(req: Request) {
  if (!getSessionFromRequest(req)) {
    return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin.from('utilisateurs').select('*').order('nom');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json((data ?? []).map(u => stripSensitive(u)));
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const payload: Record<string, any> = pickAllowed(body);
    if (isUUID(body.id)) payload.id = body.id;

    const providedPassword: string = typeof body.password === 'string' ? body.password : '';
    if (providedPassword) {
      const policyError = validatePasswordPolicy(providedPassword);
      if (policyError) return NextResponse.json({ error: policyError }, { status: 400 });
    }
    const initialPassword = providedPassword || generateTempPassword();

    if (!isUUID(payload.id)) {
      delete payload.id;
    }

    if (!isUUID(payload.entreprise_id)) {
      const { data: ent } = await supabaseAdmin.from('entreprises').select('id').limit(1);
      payload.entreprise_id = ent?.[0]?.id || '513079ed-613e-0fe5-c3d9-ab57381f80ea';
    }

    if (!isUUID(payload.role_id)) {
      const { data: r } = await supabaseAdmin.from('roles').select('id, code');
      const found = r?.find(x => x.code === payload.role_id || x.id === payload.role_id);
      payload.role_id = found?.id || r?.[0]?.id;
    }

    const { data, error } = await supabaseAdmin.from('utilisateurs').insert(payload).select().single();
    if (error) {
      console.error('[Supabase User Insert Error]', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Mot de passe haché ; changement obligatoire à la première connexion
    const credErr = await setCredentials(data.id, await hashPassword(initialPassword), true);
    if (credErr) {
      await supabaseAdmin.from('utilisateurs').delete().eq('id', data.id);
      return NextResponse.json({ error: 'Impossible d’enregistrer le mot de passe du compte.' }, { status: 500 });
    }
    return NextResponse.json(
      { ...stripSensitive(data), ...(providedPassword ? {} : { tempPassword: initialPassword }) },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(req);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const { id } = body;
    const updates: Record<string, any> = pickAllowed(body);
    if (!id) return NextResponse.json({ error: 'id requis' }, { status: 400 });

    if (updates.role_id && !isUUID(updates.role_id)) {
      const { data: r } = await supabaseAdmin.from('roles').select('id, code');
      const found = r?.find(x => x.code === updates.role_id || x.id === updates.role_id);
      if (found) updates.role_id = found.id;
      else delete updates.role_id;
    }

    let query = supabaseAdmin.from('utilisateurs').update(updates);
    if (isUUID(id)) {
      query = query.eq('id', id);
    } else if (updates.email) {
      query = query.eq('email', updates.email);
    } else {
      query = query.eq('id', id);
    }

    const { data, error } = await query.select();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data?.[0] ? stripSensitive(data[0]) : null);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin(req);
  if ('error' in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id requis' }, { status: 400 });
    if (id === auth.user.id) {
      return NextResponse.json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' }, { status: 400 });
    }

    let query = supabaseAdmin.from('utilisateurs').delete();
    if (isUUID(id)) {
      query = query.eq('id', id);
    } else {
      query = query.eq('id', id);
    }

    const { error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erreur serveur' }, { status: 500 });
  }
}
