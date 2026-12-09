'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Calendar,
  Plus,
  Search,
  BarChart3,
  ListChecks,
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit3,
  Flag,
  Users,
  ArrowLeft
} from 'lucide-react';
import { StatutTachePlanning, TachePlanning } from '../types/database';

const PHASES_TRAVAUX = [
  'Terrassement',
  'Fondations & Infrastructure',
  'Gros Œuvre',
  'Maçonnerie & Cloisonnement',
  'Étanchéité & Isolation',
  'Corps d’État Secondaires (Plomberie / Élec)',
  'Finitions & Revêtements',
  'VRD & Aménagements Extérieurs'
];

export const PlanificationView: React.FC = () => {
  const {
    currentUser,
    chantiers,
    selectedChantierId,
    currentChantier,
    structuresChantier,
    lotsTravaux,
    tachesPlanning,
    ajouterTachePlanning,
    modifierTachePlanning,
    supprimerTachePlanning,
    setActiveNav
  } = useApp();

  const [viewMode, setViewMode] = useState<'gantt' | 'liste'>('gantt');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBatiment, setFilterBatiment] = useState('ALL');
  const [filterStatut, setFilterStatut] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTache, setEditingTache] = useState<TachePlanning | null>(null);

  const [todayStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [nextMonthStr] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);

  const [formData, setFormData] = useState(() => ({
    titre: '',
    phase: PHASES_TRAVAUX[2],
    batiment_id: '',
    lot_id: '',
    date_debut: todayStr,
    date_fin: nextMonthStr,
    avancement_pct: 0,
    statut: 'PLANIFIEE' as StatutTachePlanning,
    priorite: 'NORMALE' as 'NORMALE' | 'HAUTE' | 'CRITIQUE',
    responsable_nom: '',
    effectif_prevu: 8,
    jalon: false,
    observations: ''
  }));

  const scopedChantierIds = useMemo(() => {
    if (selectedChantierId !== 'ALL') return [selectedChantierId];
    if (currentUser?.type === 'CHANTIER' && currentUser.chantiers_assignes?.length) {
      return currentUser.chantiers_assignes;
    }
    return chantiers.map(c => c.id);
  }, [selectedChantierId, currentUser, chantiers]);

  const activeChantierObj = useMemo(() => {
    if (currentChantier) return currentChantier;
    return chantiers.find(c => scopedChantierIds.includes(c.id)) || chantiers[0];
  }, [currentChantier, chantiers, scopedChantierIds]);

  const batimentsChantier = useMemo(() => {
    return structuresChantier.filter(
      s => scopedChantierIds.includes(s.chantier_id) && ['BATIMENT', 'BLOC', 'OUVRAGE'].includes(s.type)
    );
  }, [structuresChantier, scopedChantierIds]);

  const lotsChantier = useMemo(() => {
    return lotsTravaux.filter(l => scopedChantierIds.includes(l.chantier_id));
  }, [lotsTravaux, scopedChantierIds]);

  const tachesChantier = useMemo(() => {
    return tachesPlanning
      .filter(t => scopedChantierIds.includes(t.chantier_id))
      .sort((a, b) => a.date_debut.localeCompare(b.date_debut));
  }, [tachesPlanning, scopedChantierIds]);

  const filteredTaches = useMemo(() => {
    return tachesChantier.filter(t => {
      if (filterBatiment !== 'ALL' && t.batiment_id !== filterBatiment) return false;
      if (filterStatut !== 'ALL' && t.statut !== filterStatut) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          t.titre.toLowerCase().includes(q) ||
          t.phase.toLowerCase().includes(q) ||
          (t.batiment_nom || '').toLowerCase().includes(q) ||
          (t.responsable_nom || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tachesChantier, filterBatiment, filterStatut, searchTerm]);

  // Bornes temporelles pour le Gantt
  const ganttBounds = useMemo(() => {
    if (filteredTaches.length === 0) {
      const startMs = new Date(todayStr).getTime();
      const endMs = startMs + 60 * 86400000;
      return { minMs: startMs, maxMs: endMs, totalDays: 60 };
    }
    const starts = filteredTaches.map(t => new Date(t.date_debut).getTime());
    const ends = filteredTaches.map(t => new Date(t.date_fin).getTime());
    const minMs = Math.min(...starts);
    const maxMs = Math.max(...ends, minMs + 7 * 86400000);
    const totalDays = Math.max(7, Math.ceil((maxMs - minMs) / 86400000));
    return { minMs, maxMs, totalDays };
  }, [filteredTaches, todayStr]);

  // KPIs
  const stats = useMemo(() => {
    const total = tachesChantier.length;
    const enCours = tachesChantier.filter(t => t.statut === 'EN_COURS').length;
    const terminees = tachesChantier.filter(t => t.statut === 'TERMINEE').length;
    const enRetard = tachesChantier.filter(
      t => t.statut === 'EN_RETARD' || (t.statut !== 'TERMINEE' && t.date_fin < todayStr)
    ).length;
    const avgPct = total > 0 ? Math.round(tachesChantier.reduce((acc, t) => acc + t.avancement_pct, 0) / total) : 0;
    return { total, enCours, terminees, enRetard, avgPct };
  }, [tachesChantier, todayStr]);

  const openCreateModal = () => {
    setEditingTache(null);
    setFormData({
      titre: '',
      phase: PHASES_TRAVAUX[2],
      batiment_id: batimentsChantier[0]?.id || '',
      lot_id: lotsChantier[0]?.id || '',
      date_debut: todayStr,
      date_fin: nextMonthStr,
      avancement_pct: 0,
      statut: 'PLANIFIEE',
      priorite: 'NORMALE',
      responsable_nom: '',
      effectif_prevu: 8,
      jalon: false,
      observations: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: TachePlanning) => {
    setEditingTache(t);
    setFormData({
      titre: t.titre,
      phase: t.phase,
      batiment_id: t.batiment_id || '',
      lot_id: t.lot_id || '',
      date_debut: t.date_debut,
      date_fin: t.date_fin,
      avancement_pct: t.avancement_pct,
      statut: t.statut,
      priorite: t.priorite,
      responsable_nom: t.responsable_nom || '',
      effectif_prevu: t.effectif_prevu || 0,
      jalon: Boolean(t.jalon),
      observations: t.observations || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titre.trim() || !activeChantierObj) return;

    const bat = batimentsChantier.find(b => b.id === formData.batiment_id);
    const lot = lotsChantier.find(l => l.id === formData.lot_id);

    const payload = {
      chantier_id: activeChantierObj.id,
      chantier_nom: activeChantierObj.nom_projet,
      batiment_id: bat?.id || undefined,
      batiment_nom: bat?.libelle || undefined,
      lot_id: lot?.id || undefined,
      lot_libelle: lot?.libelle || undefined,
      titre: formData.titre.trim(),
      phase: formData.phase,
      date_debut: formData.date_debut,
      date_fin: formData.date_fin < formData.date_debut ? formData.date_debut : formData.date_fin,
      avancement_pct: Number(formData.avancement_pct),
      statut: Number(formData.avancement_pct) >= 100 ? 'TERMINEE' : formData.statut,
      priorite: formData.priorite,
      responsable_nom: formData.responsable_nom.trim() || undefined,
      effectif_prevu: Number(formData.effectif_prevu) || undefined,
      jalon: formData.jalon,
      observations: formData.observations.trim() || undefined
    };

    if (editingTache) {
      modifierTachePlanning(editingTache.id, payload);
    } else {
      ajouterTachePlanning(payload);
    }
    setIsModalOpen(false);
  };

  const getStatutBadge = (statut: StatutTachePlanning) => {
    switch (statut) {
      case 'TERMINEE':
        return 'bg-emerald-100 text-emerald-800';
      case 'EN_COURS':
        return 'bg-blue-100 text-blue-800';
      case 'EN_RETARD':
        return 'bg-rose-100 text-rose-800';
      case 'SUSPENDUE':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-lg border border-slate-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-300 text-xs font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              Module Planification des Travaux · Chantier
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Planning des Travaux — {activeChantierObj?.nom_projet || 'Chantier'}
            </h1>
            <p className="text-slate-300 text-sm">
              Ordonnancement des phases, lots et bâtiments, suivi des délais et jalons d’exécution.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveNav('chef-projet')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-700/70 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Espace Chef de Projet
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Planifier une Tâche
            </button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Tâches</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-blue-600 uppercase">En Cours</span>
          <div className="text-2xl font-bold text-blue-600 mt-1">{stats.enCours}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-emerald-600 uppercase">Terminées</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.terminees}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-semibold text-rose-600 uppercase">En Retard</span>
          <div className="text-2xl font-bold text-rose-600 mt-1">{stats.enRetard}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 col-span-2 lg:col-span-1">
          <span className="text-xs font-semibold text-orange-600 uppercase">Avancement Moyen</span>
          <div className="text-2xl font-bold text-orange-600 mt-1">{stats.avgPct}%</div>
        </div>
      </div>

      {/* Barre d'outils */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('gantt')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                viewMode === 'gantt'
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Diagramme Gantt
            </button>
            <button
              type="button"
              onClick={() => setViewMode('liste')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                viewMode === 'liste'
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              Tableau & Suivi
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Rechercher tâche, phase..."
                className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <select
              value={filterBatiment}
              onChange={e => setFilterBatiment(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="ALL">Tous les bâtiments</option>
              {batimentsChantier.map(b => (
                <option key={b.id} value={b.id}>
                  {b.libelle}
                </option>
              ))}
            </select>
            <select
              value={filterStatut}
              onChange={e => setFilterStatut(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="PLANIFIEE">Planifiée</option>
              <option value="EN_COURS">En cours</option>
              <option value="TERMINEE">Terminée</option>
              <option value="EN_RETARD">En retard</option>
              <option value="SUSPENDUE">Suspendue</option>
            </select>
          </div>
        </div>

        {/* VUE GANTT */}
        {viewMode === 'gantt' && (
          <div className="p-4 sm:p-6">
            {filteredTaches.length === 0 ? (
              <div className="text-center py-14 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 space-y-3">
                <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Aucune tâche planifiée pour le moment sur ce chantier.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Créer la première tâche du planning
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-2">
                  <span>Début période : {new Date(ganttBounds.minMs).toLocaleDateString('fr-FR')}</span>
                  <span>Durée affichée : {ganttBounds.totalDays} jours</span>
                  <span>Fin période : {new Date(ganttBounds.maxMs).toLocaleDateString('fr-FR')}</span>
                </div>
                <div className="space-y-2.5">
                  {filteredTaches.map(t => {
                    const startMs = new Date(t.date_debut).getTime();
                    const endMs = Math.max(new Date(t.date_fin).getTime(), startMs + 86400000);
                    const totalSpan = Math.max(1, ganttBounds.maxMs - ganttBounds.minMs);
                    const leftPct = Math.max(0, Math.min(95, ((startMs - ganttBounds.minMs) / totalSpan) * 100));
                    const widthPct = Math.max(5, Math.min(100 - leftPct, ((endMs - startMs) / totalSpan) * 100));
                    const isOverdue = t.statut !== 'TERMINEE' && t.date_fin < todayStr;

                    return (
                      <div
                        key={t.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {t.jalon && <Flag className="w-3.5 h-3.5 text-orange-500 shrink-0" />}
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{t.titre}</span>
                            {t.batiment_nom && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                                <Building2 className="w-3 h-3" /> {t.batiment_nom}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500">{t.phase}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatutBadge(t.statut)}`}>
                              {t.statut}
                            </span>
                            {isOverdue && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                                <AlertTriangle className="w-3 h-3" /> Hors délai
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span>
                              {t.date_debut} → {t.date_fin}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              className="p-1 text-slate-400 hover:text-orange-500"
                              title="Modifier"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => supprimerTachePlanning(t.id)}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Barre Gantt */}
                        <div className="relative h-6 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-hidden">
                          <div
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            className={`absolute top-1 bottom-1 rounded-md overflow-hidden flex items-center px-2 text-[10px] font-bold text-white shadow-xs ${
                              t.statut === 'TERMINEE'
                                ? 'bg-emerald-500'
                                : isOverdue || t.statut === 'EN_RETARD'
                                ? 'bg-rose-500'
                                : t.statut === 'EN_COURS'
                                ? 'bg-blue-600'
                                : 'bg-slate-500'
                            }`}
                          >
                            <div
                              style={{ width: `${t.avancement_pct}%` }}
                              className="absolute inset-y-0 left-0 bg-white/25 pointer-events-none"
                            />
                            <span className="relative z-10 truncate">{t.avancement_pct}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* VUE LISTE */}
        {viewMode === 'liste' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase">
                <tr>
                  <th className="py-3 px-4 font-semibold">Tâche & Phase</th>
                  <th className="py-3 px-4 font-semibold">Bâtiment</th>
                  <th className="py-3 px-4 font-semibold">Dates</th>
                  <th className="py-3 px-4 font-semibold">Responsable / Équipe</th>
                  <th className="py-3 px-4 font-semibold">Avancement</th>
                  <th className="py-3 px-4 font-semibold">Statut</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTaches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      Aucune tâche planifiée.
                    </td>
                  </tr>
                ) : (
                  filteredTaches.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {t.jalon && <Flag className="w-3.5 h-3.5 text-orange-500" />}
                          {t.titre}
                        </div>
                        <div className="text-[11px] text-slate-500">{t.phase}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{t.batiment_nom || 'Général'}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <div>{t.date_debut}</div>
                        <div className="text-[11px] text-slate-400">au {t.date_fin}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <div>{t.responsable_nom || '—'}</div>
                        {t.effectif_prevu && (
                          <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Users className="w-3 h-3" /> {t.effectif_prevu} ouvriers
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={t.avancement_pct}
                            onChange={e => {
                              const val = Number(e.target.value);
                              modifierTachePlanning(t.id, {
                                avancement_pct: val,
                                statut: val >= 100 ? 'TERMINEE' : val > 0 ? 'EN_COURS' : 'PLANIFIEE'
                              });
                            }}
                            className="w-20 accent-orange-500"
                          />
                          <span className="font-bold w-9">{t.avancement_pct}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatutBadge(t.statut)}`}>
                          {t.statut}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(t)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-orange-500"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => supprimerTachePlanning(t.id)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Création / Modification Tâche */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingTache ? 'Modifier la Tâche Planifiée' : 'Planifier une Nouvelle Tâche'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Intitulé de la tâche *
                </label>
                <input
                  type="text"
                  required
                  value={formData.titre}
                  onChange={e => setFormData({ ...formData, titre: e.target.value })}
                  placeholder="Ex: Coulage dalle R+3 Bâtiment A"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Phase de travaux</label>
                  <select
                    value={formData.phase}
                    onChange={e => setFormData({ ...formData, phase: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {PHASES_TRAVAUX.map(p => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Bâtiment / Bloc</label>
                  <select
                    value={formData.batiment_id}
                    onChange={e => setFormData({ ...formData, batiment_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="">-- Général / Tout le chantier --</option>
                    {batimentsChantier.map(b => (
                      <option key={b.id} value={b.id}>
                        {b.libelle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Date de début *</label>
                  <input
                    type="date"
                    required
                    value={formData.date_debut}
                    onChange={e => setFormData({ ...formData, date_debut: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Date de fin prévue *</label>
                  <input
                    type="date"
                    required
                    value={formData.date_fin}
                    onChange={e => setFormData({ ...formData, date_fin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Statut</label>
                  <select
                    value={formData.statut}
                    onChange={e => setFormData({ ...formData, statut: e.target.value as StatutTachePlanning })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="PLANIFIEE">Planifiée</option>
                    <option value="EN_COURS">En cours</option>
                    <option value="TERMINEE">Terminée</option>
                    <option value="EN_RETARD">En retard</option>
                    <option value="SUSPENDUE">Suspendue</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Priorité</label>
                  <select
                    value={formData.priorite}
                    onChange={e => setFormData({ ...formData, priorite: e.target.value as 'NORMALE' | 'HAUTE' | 'CRITIQUE' })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="NORMALE">Normale</option>
                    <option value="HAUTE">Haute</option>
                    <option value="CRITIQUE">Critique</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Avancement (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.avancement_pct}
                    onChange={e => setFormData({ ...formData, avancement_pct: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Responsable / Chef d’équipe</label>
                  <input
                    type="text"
                    value={formData.responsable_nom}
                    onChange={e => setFormData({ ...formData, responsable_nom: e.target.value })}
                    placeholder="Ex: Karim Benali"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Effectif prévu</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.effectif_prevu}
                    onChange={e => setFormData({ ...formData, effectif_prevu: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formData.jalon}
                  onChange={e => setFormData({ ...formData, jalon: e.target.checked })}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                />
                <span className="font-medium text-slate-700 dark:text-slate-300">Marquer comme jalon clé (Milestone)</span>
              </label>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Observations</label>
                <textarea
                  rows={2}
                  value={formData.observations}
                  onChange={e => setFormData({ ...formData, observations: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold"
                >
                  {editingTache ? 'Enregistrer' : 'Ajouter au Planning'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
