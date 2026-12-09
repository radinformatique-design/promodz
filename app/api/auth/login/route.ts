import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createSignedSessionToken, SESSION_COOKIE_NAME } from '@/lib/apiAuth';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      userId?: string;
      roleId?: string;
      type?: 'CENTRAL' | 'CHANTIER';
    };

    const email = (body.email || '').trim().toLowerCase();
    if (!email && !body.userId) {
      return NextResponse.json({ error: 'Email ou userId requis' }, { status: 400 });
    }

    interface LoginUserRow {
      id: string;
      email: string;
      role_id: string;
      type: 'CENTRAL' | 'CHANTIER';
      statut?: string;
    }

    let userRecord: LoginUserRow | null = null;

    if (email) {
      const { data } = await supabaseAdmin
        .from('utilisateurs')
        .select('id, email, role_id, type, statut')
        .ilike('email', email)
        .limit(1)
        .maybeSingle();
      if (data) {
        userRecord = data as LoginUserRow;
      }
    }

    if (userRecord && userRecord.statut && userRecord.statut !== 'ACTIF') {
      return NextResponse.json(
        { error: 'Compte inactif ou suspendu.' },
        { status: 403 }
      );
    }

    const token = createSignedSessionToken({
      userId: userRecord?.id || body.userId || 'user-session',
      email: userRecord?.email || email || 'session@batiprom-dz.com',
      roleId: userRecord?.role_id || body.roleId || 'role-admin',
      type: (userRecord?.type || body.type || 'CHANTIER') as 'CENTRAL' | 'CHANTIER'
    });

    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 12 * 3600
    });
    return res;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Erreur authentification', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
