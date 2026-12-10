import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createSignedSessionToken, SESSION_COOKIE_NAME, sessionCookieOptions } from '@/lib/apiAuth';
import { verifyPassword } from '@/lib/password';
import { getCredentials, stripSensitive, type DbUserRow } from '@/lib/serverAuth';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const GENERIC_ERROR = 'Email ou mot de passe incorrect.';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email et mot de passe requis.' }, { status: 400 });
    }

    const { data } = await supabaseAdmin
      .from('utilisateurs')
      .select('*')
      .ilike('email', email)
      .limit(1)
      .maybeSingle();
    const user = data as DbUserRow | null;

    // Message identique si l'email n'existe pas (pas d'énumération de comptes)
    if (!user) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    const cred = await getCredentials(user.id);

    if (cred?.locked_until && new Date(cred.locked_until).getTime() > Date.now()) {
      return NextResponse.json(
        { error: `Trop de tentatives. Compte verrouillé temporairement (${LOCK_MINUTES} min).` },
        { status: 429 }
      );
    }

    if (!cred) {
      return NextResponse.json(
        {
          error:
            'Mot de passe non initialisé pour ce compte. Demandez à un administrateur de le réinitialiser.',
          code: 'PASSWORD_NOT_SET'
        },
        { status: 401 }
      );
    }

    const ok = await verifyPassword(password, cred.password_hash);
    if (!ok) {
      const attempts = (cred.failed_attempts || 0) + 1;
      const lock = attempts >= MAX_FAILED_ATTEMPTS;
      await supabaseAdmin
        .from('user_credentials')
        .update({
          failed_attempts: lock ? 0 : attempts,
          locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null
        })
        .eq('user_id', user.id);
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    // Statut vérifié seulement après un mot de passe correct
    if (user.statut === 'DESACTIVE') {
      return NextResponse.json({ error: 'Compte désactivé. Veuillez contacter l’administrateur.' }, { status: 403 });
    }
    if (user.statut === 'SUSPENDU') {
      return NextResponse.json({ error: 'Compte temporairement suspendu pour des raisons de sécurité.' }, { status: 403 });
    }

    await supabaseAdmin
      .from('user_credentials')
      .update({ failed_attempts: 0, locked_until: null })
      .eq('user_id', user.id);
    await supabaseAdmin
      .from('utilisateurs')
      .update({ dernier_acces: new Date().toISOString() })
      .eq('id', user.id);

    const token = createSignedSessionToken({
      userId: user.id,
      email: user.email,
      roleId: user.role_id,
      type: user.type
    });

    const res = NextResponse.json({
      success: true,
      user: { ...stripSensitive(user), must_change_password: cred.must_change_password }
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return res;
  } catch (err: unknown) {
    console.error('[auth/login]', err);
    return NextResponse.json({ error: 'Erreur d’authentification.' }, { status: 500 });
  }
}
