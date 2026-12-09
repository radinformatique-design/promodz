-- Migration Supabase : Chef de Projet (Affectation Bâtiments) & Planification des Travaux
-- À exécuter dans Supabase SQL Editor si ces colonnes/tables n'existent pas encore.

ALTER TABLE IF EXISTS public.employes
  ADD COLUMN IF NOT EXISTS batiment_id TEXT,
  ADD COLUMN IF NOT EXISTS batiment_nom TEXT,
  ADD COLUMN IF NOT EXISTS date_affectation_batiment TEXT;

CREATE TABLE IF NOT EXISTS public.taches_planning (
  id TEXT PRIMARY KEY,
  chantier_id TEXT NOT NULL,
  chantier_nom TEXT,
  batiment_id TEXT,
  batiment_nom TEXT,
  lot_id TEXT,
  lot_libelle TEXT,
  titre TEXT NOT NULL,
  phase TEXT NOT NULL,
  date_debut TEXT NOT NULL,
  date_fin TEXT NOT NULL,
  avancement_pct INTEGER NOT NULL DEFAULT 0,
  statut TEXT NOT NULL DEFAULT 'PLANIFIEE',
  priorite TEXT NOT NULL DEFAULT 'NORMALE',
  responsable_nom TEXT,
  effectif_prevu INTEGER,
  jalon BOOLEAN NOT NULL DEFAULT FALSE,
  observations TEXT,
  cree_par_id TEXT,
  cree_par_nom TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_taches_planning_chantier ON public.taches_planning(chantier_id);
