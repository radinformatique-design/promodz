import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateTempPassword, hashPassword } from '@/lib/password';
import { requireAdmin, setCredentials } from '@/lib/serverAuth';

/** Réinitialisation par un administrateur : génère un mot de passe temporaire (changement imposé). */
export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if ('error' in auth) return auth.error;

  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email || '').trim().toLowerCase();
    if (!email) return NextResponse.json({ error: 'Email requis.' }, { status: 400 });

    const { data: target } = await supabaseAdmin
      .from('utilisateurs')
      .select('id, nom, prenom')
      .ilike('email', email)
      .maybeSingle();
    if (!target) {
      return NextResponse.json({ error: 'Aucun utilisateur trouvé avec cette adresse email.' }, { status: 404 });
    }

    const tempPassword = generateTempPassword();
    const err = await setCredentials(target.id, await hashPassword(tempPassword), true);
    if (err) return NextResponse.json({ error: 'Impossible d’enregistrer le mot de passe.' }, { status: 500 });

    return NextResponse.json({
      success: true,
      message: `Le mot de passe a été réinitialisé avec succès pour ${target.prenom} ${target.nom}.`,
      tempPassword
    });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
