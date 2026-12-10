import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/apiAuth';
import { hashPassword, validatePasswordPolicy, verifyPassword } from '@/lib/password';
import { getCredentials, setCredentials } from '@/lib/serverAuth';

export async function POST(req: Request) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });

  try {
    const body = (await req.json()) as { currentPassword?: string; newPassword?: string };
    const currentPassword = body.currentPassword || '';
    const newPassword = body.newPassword || '';

    const policyError = validatePasswordPolicy(newPassword);
    if (policyError) return NextResponse.json({ error: policyError }, { status: 400 });

    const cred = await getCredentials(session.userId);
    if (!cred || !(await verifyPassword(currentPassword, cred.password_hash))) {
      return NextResponse.json({ error: 'L’ancien mot de passe saisi est incorrect.' }, { status: 400 });
    }
    if (newPassword === currentPassword) {
      return NextResponse.json({ error: 'Le nouveau mot de passe doit être différent de l’ancien.' }, { status: 400 });
    }

    const err = await setCredentials(session.userId, await hashPassword(newPassword), false);
    if (err) return NextResponse.json({ error: 'Impossible d’enregistrer le mot de passe.' }, { status: 500 });
    return NextResponse.json({ success: true, message: 'Votre mot de passe a été modifié avec succès.' });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
