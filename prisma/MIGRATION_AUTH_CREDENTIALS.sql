-- ============================================================
-- Authentification serveur : mots de passe hachés (scrypt) dans une table dédiée.
-- À exécuter UNE FOIS dans l'éditeur SQL de Supabase.
-- La table est protégée par RLS sans aucune policy : la clé "anon" ne peut rien lire ;
-- seule la clé service_role (utilisée par les routes API) y accède.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_credentials (
  user_id UUID PRIMARY KEY REFERENCES public.utilisateurs(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_credentials FROM anon, authenticated;

-- ============================================================
-- Matrice RBAC partagée (auparavant stockée uniquement dans le navigateur de l'admin)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.rbac_matrix (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  matrix JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.rbac_matrix ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rbac_matrix FROM anon, authenticated;
