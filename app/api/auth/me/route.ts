import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/apiAuth';
import { getCredentials, getUserFromSession, stripSensitive } from '@/lib/serverAuth';

/** Restaure la session à partir du cookie (rechargement de page, autre onglet…). */
export async function GET(req: Request) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });

  const user = await getUserFromSession(session);
  if (!user || (user.statut && user.statut !== 'ACTIF')) {
    return NextResponse.json({ error: 'Session invalide.' }, { status: 401 });
  }
  const cred = await getCredentials(user.id);
  return NextResponse.json({
    user: { ...stripSensitive(user), must_change_password: cred?.must_change_password ?? false }
  });
}
