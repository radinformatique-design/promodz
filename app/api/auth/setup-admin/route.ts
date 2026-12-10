import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { ROLE_CODE_TO_UUID } from '@/data/systemConstants';

const ADMIN_ROLE_UUID = ROLE_CODE_TO_UUID.ADMINISTRATEUR; // 'e1765d0a-e4f1-6f94-9f3c-d757a576d60e'

async function checkHasAdmin(): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('utilisateurs')
    .select('id')
    .eq('role_id', ADMIN_ROLE_UUID)
    .limit(1);

  if (error) {
    console.error('[setup-admin GET error]', error.message);
    // Par sécurité, en cas d'erreur DB on considère qu'un admin existe pour ne pas exposer la création
    return true;
  }
  return Array.isArray(data) && data.length > 0;
}

export async function GET() {
  const hasAdmin = await checkHasAdmin();
  return NextResponse.json({ hasAdmin });
}

export async function POST(req: Request) {
  try {
    // 1. Verrou strict côté serveur : refuser si un administrateur existe déjà
    const alreadyExists = await checkHasAdmin();
    if (alreadyExists) {
      return NextResponse.json(
        { error: 'Un compte administrateur existe déjà. Création impossible depuis la page de connexion.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      nom?: string;
      prenom?: string;
      email?: string;
      telephone?: string;
      password?: string;
    };

    const nom = (body.nom || '').trim();
    const prenom = (body.prenom || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const telephone = (body.telephone || '+213 550 00 00 00').trim();
    const password = body.password || '';

    if (!nom || !prenom || !email || password.length < 6) {
      return NextResponse.json(
        { error: 'Nom, prénom, email valide et mot de passe (min 6 caractères) sont obligatoires.' },
        { status: 400 }
      );
    }

    // 2. S'assurer que le rôle ADMINISTRATEUR existe dans la table roles
    await supabaseAdmin.from('roles').upsert([
      {
        id: ADMIN_ROLE_UUID,
        code: 'ADMINISTRATEUR',
        libelle: 'Administrateur Central',
        description: 'Accès décisionnel complet',
        type_acces: 'CENTRAL'
      }
    ]);

    // 3. Récupérer ou créer l'entreprise par défaut
    let { data: entRows } = await supabaseAdmin.from('entreprises').select('id').limit(1);
    let entrepriseId = entRows?.[0]?.id;
    if (!entrepriseId) {
      const { data: createdEnt } = await supabaseAdmin
        .from('entreprises')
        .insert([
          {
            raison_sociale: 'BatiProm Algérie SPA',
            nom_commercial: 'BatiProm Immobilier',
            forme_juridique: 'SPA',
            capital_social: 100000000,
            rc: '16/00-0000000B26',
            nif: '000000000000000',
            nis: '000000000000000',
            article_imposition: '16000000000',
            agrement_promoteur: 'AGR-000-2026',
            adresse_siege: 'Alger',
            wilaya: 'Alger',
            telephone,
            email
          }
        ])
        .select('id')
        .single();
      entrepriseId = createdEnt?.id;
    }

    // 4. Créer le premier compte Administrateur
    const { data: user, error: insertErr } = await supabaseAdmin
      .from('utilisateurs')
      .insert([
        {
          entreprise_id: entrepriseId,
          nom,
          prenom,
          email,
          telephone,
          poste: 'Administrateur Central',
          type: 'CENTRAL',
          role_id: ADMIN_ROLE_UUID,
          statut: 'ACTIF',
          chantiers_assignes: []
        }
      ])
      .select()
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erreur serveur' },
      { status: 500 }
    );
  }
}
