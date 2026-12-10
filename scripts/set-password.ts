/**
 * Définit (ou réinitialise) le mot de passe d'un utilisateur existant, en base.
 * Usage : npm run set-password -- email@exemple.com "NouveauMotDePasse"
 * Nécessite NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (fichier .env).
 */
try {
  process.loadEnvFile('.env');
} catch {
  /* variables déjà présentes dans l'environnement */
}

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Usage : npm run set-password -- <email> <motdepasse>');
    process.exit(1);
  }
  const { createClient } = await import('@supabase/supabase-js');
  const { hashPassword, validatePasswordPolicy } = await import('../lib/password');

  const policyError = validatePasswordPolicy(password);
  if (policyError) {
    console.error(policyError);
    process.exit(1);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants.');
    process.exit(1);
  }
  const db = createClient(url, key, { auth: { persistSession: false } });

  const { data: user } = await db.from('utilisateurs').select('id, email').ilike('email', email.trim()).maybeSingle();
  if (!user) {
    console.error(`Utilisateur introuvable : ${email}`);
    process.exit(1);
  }
  const { error } = await db.from('user_credentials').upsert(
    {
      user_id: user.id,
      password_hash: await hashPassword(password),
      must_change_password: false,
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    console.error('Erreur :', error.message, '\nLa migration prisma/MIGRATION_AUTH_CREDENTIALS.sql a-t-elle été exécutée ?');
    process.exit(1);
  }
  console.log(`✅ Mot de passe défini pour ${user.email}`);
}

main();
