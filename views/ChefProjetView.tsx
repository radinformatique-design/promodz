'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Building2,
  Users,
  Truck,
  Package,
  ClipboardCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  MapPin,
  Clock,
  ShieldCheck,
  ArrowRight,
  Wrench,
  Calendar
} from 'lucide-react';
import { DemandeAchat, Employe } from '../types/database';
import { OutillagePanel } from '../components/OutillagePanel';

type ChefProjetTab = 'personnel' | 'materiel' | 'stock' | 'visa-da';

export const ChefProjetView: React.FC = () => {
  const {
    currentUser,
    chantiers,
    selectedChantierId,
    currentChantier,
    employes,
    structuresChantier,
    vehicules,
    articlesStock,
    mouvementsStock,
    demandesAchat,
    affecterEmployeBatiment,
    ajouterStructureBatiment,
    viserDemandeAchatChefProjet,
    setActiveNav
  } = useApp();

  const [activeTab, setActiveTab] = useState<ChefProjetTab>('visa-da');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBatiment, setFilterBatiment] = useState<string>('ALL');
  const [filterDaStatut, setFilterDaStatut] = useState<string>('A_VISER');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal ajout bâtiment
  const [isAddBatimentOpen, setIsAddBatimentOpen] = useState(false);
  const [newBatimentNom, setNewBatimentNom] = useState('');
  const [newBatimentType, setNewBatimentType] = useState<'BATIMENT' | 'BLOC' | 'OUVRAGE'>('BATIMENT');

  // Modal visa / refus DA
  const [daModal, setDaModal] = useState<{ da: DemandeAchat; decision: 'VALIDER' | 'REFUSER' } | null>(null);
  const [daCommentaire, setDaCommentaire] = useState('');

  // Périmètre chantier strict : si utilisateur CHANTIER, restreint à ses chantiers assignés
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

  // Bâtiments / Structures du chantier
  const batimentsChantier = useMemo(() => {
    return structuresChantier.filter(
      s => scopedChantierIds.includes(s.chantier_id) && ['BATIMENT', 'BLOC', 'OUVRAGE'].includes(s.type)
    );
  }, [structuresChantier, scopedChantierIds]);

  // Personnel du chantier
  const personnelChantier = useMemo(() => {
    return employes.filter(e => scopedChantierIds.includes(e.chantier_actuel_id));
  }, [employes, scopedChantierIds]);

  const filteredPersonnel = useMemo(() => {
    return personnelChantier.filter(e => {
      if (filterBatiment === 'UNASSIGNED' && e.batiment_id) return false;
      if (filterBatiment !== 'ALL' && filterBatiment !== 'UNASSIGNED' && e.batiment_id !== filterBatiment) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          e.nom.toLowerCase().includes(q) ||
          e.prenom.toLowerCase().includes(q) ||
          e.matricule.toLowerCase().includes(q) ||
          String(e.qualification).toLowerCase().includes(q) ||
          (e.batiment_nom || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [personnelChantier, filterBatiment, searchTerm]);

  // Matériel affecté au chantier
  const materielChantier = useMemo(() => {
    return vehicules.filter(v => v.chantier_id && scopedChantierIds.includes(v.chantier_id));
  }, [vehicules, scopedChantierIds]);

  const filteredMateriel = useMemo(() => {
    if (!searchTerm) return materielChantier;
    const q = searchTerm.toLowerCase();
    return materielChantier.filter(
      v =>
        v.num_interne.toLowerCase().includes(q) ||
        v.marque.toLowerCase().includes(q) ||
        v.modele.toLowerCase().includes(q) ||
        v.immatriculation.toLowerCase().includes(q) ||
        (v.conducteur_nom || '').toLowerCase().includes(q)
    );
  }, [materielChantier, searchTerm]);

  // Stock du chantier
  const stockChantier = useMemo(() => {
    return articlesStock.filter(a => scopedChantierIds.includes(a.chantier_id));
  }, [articlesStock, scopedChantierIds]);

  const filteredStock = useMemo(() => {
    if (!searchTerm) return stockChantier;
    const q = searchTerm.toLowerCase();
    return stockChantier.filter(
      a =>
        a.designation.toLowerCase().includes(q) ||
        a.code_article.toLowerCase().includes(q) ||
        a.famille.toLowerCase().includes(q)
    );
  }, [stockChantier, searchTerm]);

  const mouvementsChantier = useMemo(() => {
    return mouvementsStock
      .filter(m => scopedChantierIds.includes(m.chantier_id))
      .slice(0, 8);
  }, [mouvementsStock, scopedChantierIds]);

  // Demandes d'achat du chantier
  const dasChantier = useMemo(() => {
    return demandesAchat.filter(d => scopedChantierIds.includes(d.chantier_id));
  }, [demandesAchat, scopedChantierIds]);

  const dasAViser = useMemo(() => {
    return dasChantier.filter(d => d.statut === 'EN_ATTENTE_CHEF_PROJET');
  }, [dasChantier]);

  const filteredDas = useMemo(() => {
    return dasChantier.filter(d => {
      if (filterDaStatut === 'A_VISER' && d.statut !== 'EN_ATTENTE_CHEF_PROJET') return false;
      if (filterDaStatut !== 'ALL' && filterDaStatut !== 'A_VISER' && d.statut !== filterDaStatut) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          d.numero_da.toLowerCase().includes(q) ||
          d.designation_produit.toLowerCase().includes(q) ||
          d.demandeur_nom.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dasChantier, filterDaStatut, searchTerm]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleAffecterBatiment = (emp: Employe, batimentId: string) => {
    if (!batimentId) {
      const res = affecterEmployeBatiment(emp.id, '', '');
      showToast(res.success ? 'success' : 'error', res.message);
      return;
    }
    const bat = batimentsChantier.find(b => b.id === batimentId);
    if (!bat) return;
    const res = affecterEmployeBatiment(emp.id, bat.id, bat.libelle);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handleAddBatiment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatimentNom.trim() || !activeChantierObj) return;
    const created = ajouterStructureBatiment(activeChantierObj.id, newBatimentNom.trim(), newBatimentType);
    setNewBatimentNom('');
    setIsAddBatimentOpen(false);
    showToast('success', `Structure "${created.libelle}" ajoutée au chantier ${activeChantierObj.nom_projet}.`);
  };

  const handleConfirmVisaDa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!daModal) return;
    if (daModal.decision === 'REFUSER' && !daCommentaire.trim()) {
      showToast('error', 'Veuillez indiquer un motif de refus pour le Conducteur de Travaux.');
      return;
    }
    const res = viserDemandeAchatChefProjet(daModal.da.id, daModal.decision, daCommentaire);
    showToast(res.success ? 'success' : 'error', res.message);
    setDaModal(null);
    setDaCommentaire('');
  };

  const stockCritiqueCount = stockChantier.filter(a => a.quantite_stock <= a.seuil_alerte_minimum).length;
  const personnelAffecteCount = personnelChantier.filter(e => Boolean(e.batiment_id)).length;

  return (
    <div className="space-y-6">
      {/* En-tête Espace Chef de Projet (Chantier) */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-lg border border-slate-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 text-orange-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Compte Chantier Dédié · Chef de Projet
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Espace Chef de Projet — {activeChantierObj?.nom_projet || 'Chantier Assigné'}
            </h1>
            <p className="text-slate-300 text-sm flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-orange-400" />
                {activeChantierObj ? `${activeChantierObj.wilaya} (${activeChantierObj.code_chantier})` : 'Périmètre chantier'}
              </span>
              <span>•</span>
              <span>Supervision Matériel, Personnel par Bâtiment, Stock & Visa DA</span>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveNav('planification')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Calendar className="w-4 h-4" />
              Planification des Travaux
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('visa-da')}
          className={`text-left p-4 rounded-xl border transition-all bg-white dark:bg-slate-900 ${
            activeTab === 'visa-da' ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">DA à Viser (après CT)</span>
            <div className="p-2 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{dasAViser.length}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {dasChantier.length} demandes au total sur le chantier
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('personnel')}
          className={`text-left p-4 rounded-xl border transition-all bg-white dark:bg-slate-900 ${
            activeTab === 'personnel' ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Personnel Chantier</span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{personnelChantier.length}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {personnelAffecteCount} affecté(s) à {batimentsChantier.length} bâtiment(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('materiel')}
          className={`text-left p-4 rounded-xl border transition-all bg-white dark:bg-slate-900 ${
            activeTab === 'materiel' ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Matériel & Engins</span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{materielChantier.length}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {materielChantier.filter(v => v.statut === 'EN_PANNE').length} en panne / maintenance
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={`text-left p-4 rounded-xl border transition-all bg-white dark:bg-slate-900 ${
            activeTab === 'stock' ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Stock Chantier</span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">{stockChantier.length}</div>
          <p className={`text-xs mt-1 font-medium ${stockCritiqueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {stockCritiqueCount} article(s) sous seuil d’alerte
          </p>
        </button>
      </div>

      {/* Barre d'onglets + Recherche */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'visa-da', label: 'Visa Demandes d’Achat', icon: ClipboardCheck, count: dasAViser.length },
              { id: 'personnel', label: 'Personnel & Bâtiments', icon: Users, count: personnelChantier.length },
              { id: 'materiel', label: 'Matériel Chantier', icon: Truck, count: materielChantier.length },
              { id: 'stock', label: 'Consultation Stock', icon: Package, count: stockChantier.length }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as ChefProjetTab);
                    setSearchTerm('');
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Rechercher..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>
        </div>

        {/* CONTENU TAB 1: VISA DEMANDES D'ACHAT */}
        {activeTab === 'visa-da' && (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Visa des Demandes d’Achat (après Conducteur de Travaux)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Les demandes émises par le Conducteur de Travaux nécessitent votre visa avant d’être transmises à la Direction Générale.
                </p>
              </div>
              <select
                value={filterDaStatut}
                onChange={e => setFilterDaStatut(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <option value="A_VISER">À viser par Chef de Projet ({dasAViser.length})</option>
                <option value="ALL">Toutes les DA du chantier ({dasChantier.length})</option>
                <option value="EN_ATTENTE_DIRECTION">Transmises à la Direction</option>
                <option value="EN_ATTENTE_COMPTABILITE">En attente Comptabilité</option>
                <option value="VALIDEE">Validées</option>
                <option value="REFUSEE">Refusées</option>
              </select>
            </div>

            {filteredDas.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                <ClipboardCheck className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {filterDaStatut === 'A_VISER'
                    ? 'Aucune demande d’achat en attente de votre visa.'
                    : 'Aucune demande d’achat trouvée pour ces critères.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDas.map(da => (
                  <div
                    key={da.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      da.statut === 'EN_ATTENTE_CHEF_PROJET'
                        ? 'bg-orange-50/40 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800/60'
                        : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                            {da.numero_da}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              da.niveau_urgence === 'CRITIQUE_ARRET_CHANTIER'
                                ? 'bg-rose-100 text-rose-800'
                                : da.niveau_urgence === 'URGENT'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {da.niveau_urgence}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              da.statut === 'EN_ATTENTE_CHEF_PROJET'
                                ? 'bg-orange-100 text-orange-800'
                                : da.statut === 'EN_ATTENTE_DIRECTION'
                                ? 'bg-purple-100 text-purple-800'
                                : da.statut === 'REFUSEE'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {da.statut === 'EN_ATTENTE_CHEF_PROJET' ? '⏳ En attente de votre visa' : da.statut}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {da.designation_produit} —{' '}
                          <span className="text-orange-600 dark:text-orange-400">
                            {da.quantite_demandee} {da.unite_mesure}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Demandeur : <strong>{da.demandeur_nom}</strong> ({da.demandeur_role}) • Besoin le :{' '}
                          <strong>{da.date_besoin_chantier}</strong>
                          {da.estimation_budget_dzd ? ` • Budget estimé : ${da.estimation_budget_dzd.toLocaleString('fr-DZ')} DZD` : ''}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                          « {da.justification} »
                        </p>
                      </div>

                      {da.statut === 'EN_ATTENTE_CHEF_PROJET' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setDaModal({ da, decision: 'VALIDER' });
                              setDaCommentaire('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Viser & Transmettre
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDaModal({ da, decision: 'REFUSER' });
                              setDaCommentaire('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTENU TAB 2: PERSONNEL & AFFECTATION AUX BÂTIMENTS */}
        {activeTab === 'personnel' && (
          <div className="p-4 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Personnel du Chantier & Affectation aux Bâtiments
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Consultez les effectifs affectés à votre chantier et répartissez-les sur les différents bâtiments / blocs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterBatiment}
                  onChange={e => setFilterBatiment(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <option value="ALL">Tous les bâtiments ({personnelChantier.length})</option>
                  <option value="UNASSIGNED">
                    Non affectés à un bâtiment ({personnelChantier.filter(e => !e.batiment_id).length})
                  </option>
                  {batimentsChantier.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.libelle} ({personnelChantier.filter(e => e.batiment_id === b.id).length})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setIsAddBatimentOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-orange-500 hover:bg-slate-800 dark:hover:bg-orange-600 text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter un Bâtiment
                </button>
              </div>
            </div>

            {/* Récapitulatif par Bâtiment */}
            {batimentsChantier.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {batimentsChantier.map(bat => {
                  const count = personnelChantier.filter(e => e.batiment_id === bat.id).length;
                  return (
                    <div
                      key={bat.id}
                      onClick={() => setFilterBatiment(filterBatiment === bat.id ? 'ALL' : bat.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                        filterBatiment === bat.id
                          ? 'bg-orange-50 dark:bg-orange-950/30 border-orange-400'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-orange-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        <Building2 className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span className="truncate">{bat.libelle}</span>
                      </div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">{count} ouvrier(s)</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Table du personnel */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Matricule</th>
                    <th className="py-3 px-4 font-semibold">Nom & Prénom</th>
                    <th className="py-3 px-4 font-semibold">Qualification / Catégorie</th>
                    <th className="py-3 px-4 font-semibold">Téléphone</th>
                    <th className="py-3 px-4 font-semibold">Statut</th>
                    <th className="py-3 px-4 font-semibold">Affectation Bâtiment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredPersonnel.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        Aucun personnel trouvé sur ce chantier.
                      </td>
                    </tr>
                  ) : (
                    filteredPersonnel.map(emp => (
                      <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {emp.matricule}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {emp.prenom} {emp.nom}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          <div>{emp.qualification}</div>
                          <div className="text-[10px] text-slate-400">{emp.categorie}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{emp.telephone}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              emp.statut === 'ACTIF'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {emp.statut}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={emp.batiment_id || ''}
                            onChange={e => handleAffecterBatiment(emp, e.target.value)}
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-orange-500/30"
                          >
                            <option value="">-- Non affecté --</option>
                            {batimentsChantier.map(b => (
                              <option key={b.id} value={b.id}>
                                {b.libelle}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CONTENU TAB 3: MATÉRIEL DU CHANTIER */}
        {activeTab === 'materiel' && (
          <div className="p-4 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Liste du Matériel & Engins sur le Chantier
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Consultation en temps réel du parc matériel affecté à votre chantier.
              </p>
            </div>

            {filteredMateriel.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                <Truck className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Aucun matériel ou engin affecté à ce chantier.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMateriel.map(v => (
                  <div
                    key={v.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-400">
                          {v.num_interne}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {v.marque} {v.modele}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{v.immatriculation}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          v.statut === 'EN_PANNE'
                            ? 'bg-rose-100 text-rose-800'
                            : v.statut === 'EN_MAINTENANCE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {v.statut}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Catégorie :</span>
                        <span className="font-medium">{v.categorie || 'Engin / Véhicule'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Conducteur :</span>
                        <span className="font-medium">{v.conducteur_nom || 'Non assigné'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Compteur :</span>
                        <span className="font-medium">
                          {v.compteur_type === 'HEURES'
                            ? `${v.heures_fonctionnement} h`
                            : `${v.kilometrage.toLocaleString('fr-DZ')} km`}
                        </span>
                      </div>
                      {v.ct_statut && v.ct_statut !== 'VALIDE' && (
                        <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold pt-1">
                          <Wrench className="w-3.5 h-3.5" />
                          Contrôle technique : {v.ct_statut}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTENU TAB 4: STOCK DU CHANTIER */}
        {activeTab === 'stock' && (
          <div className="p-4 sm:p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Consultation du Stock Magasin Chantier
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Suivi des quantités disponibles, seuils d’alerte et derniers mouvements de stock.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Code</th>
                    <th className="py-3 px-4 font-semibold">Désignation</th>
                    <th className="py-3 px-4 font-semibold">Famille</th>
                    <th className="py-3 px-4 font-semibold">Stock Actuel</th>
                    <th className="py-3 px-4 font-semibold">Seuil Alerte</th>
                    <th className="py-3 px-4 font-semibold">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredStock.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        Aucun article en stock pour ce chantier.
                      </td>
                    </tr>
                  ) : (
                    filteredStock.map(art => {
                      const isCritique = art.quantite_stock <= art.seuil_alerte_minimum;
                      return (
                        <tr key={art.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {art.code_article}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                            {art.designation}
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{art.famille}</td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                            {art.quantite_stock} {art.unite_mesure}
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {art.seuil_alerte_minimum} {art.unite_mesure}
                          </td>
                          <td className="py-3 px-4">
                            {art.quantite_stock <= 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                <AlertTriangle className="w-3 h-3" /> Rupture
                              </span>
                            ) : isCritique ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                <AlertTriangle className="w-3 h-3" /> Seuil Bas
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3" /> Disponible
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {mouvementsChantier.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Derniers Mouvements de Stock
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {mouvementsChantier.map(m => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{m.article_designation}</span>
                        <div className="text-[11px] text-slate-500">
                          {m.type_mouvement} · {m.date_mouvement} · {m.auteur_nom}
                        </div>
                      </div>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {m.type_mouvement === 'SORTIE_CHANTIER' || m.type_mouvement === 'TRANSFERT_SORTANT' ? '-' : '+'}
                        {m.quantite}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Consultation Outillage du Chantier (Lecture seule - géré par le Magasinier) */}
            <OutillagePanel
              chantierIds={scopedChantierIds}
              chantiers={chantiers}
              canManage={false}
              title="Outillage du Chantier (Consultation)"
            />
          </div>
        )}
      </div>

      {/* Modal Ajout Bâtiment */}
      {isAddBatimentOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Ajouter un Bâtiment / Bloc</h3>
            <form onSubmit={handleAddBatiment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Type</label>
                <select
                  value={newBatimentType}
                  onChange={e => setNewBatimentType(e.target.value as 'BATIMENT' | 'BLOC' | 'OUVRAGE')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="BATIMENT">Bâtiment</option>
                  <option value="BLOC">Bloc</option>
                  <option value="OUVRAGE">Ouvrage / Zone</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Libellé (ex: Bâtiment A, Bloc B) *
                </label>
                <input
                  type="text"
                  required
                  value={newBatimentNom}
                  onChange={e => setNewBatimentNom(e.target.value)}
                  placeholder="Ex: Bâtiment A - Résidence"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddBatimentOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-orange-500 hover:bg-orange-600 text-white"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Visa / Refus Demande d'Achat */}
      {daModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {daModal.decision === 'VALIDER' ? 'Viser et transmettre la DA' : 'Refuser la Demande d’Achat'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong>{daModal.da.numero_da}</strong> — {daModal.da.designation_produit} ({daModal.da.quantite_demandee}{' '}
              {daModal.da.unite_mesure})
            </p>
            <form onSubmit={handleConfirmVisaDa} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {daModal.decision === 'VALIDER' ? 'Observation / Visa (optionnel)' : 'Motif du refus (obligatoire) *'}
                </label>
                <textarea
                  rows={3}
                  required={daModal.decision === 'REFUSER'}
                  value={daCommentaire}
                  onChange={e => setDaCommentaire(e.target.value)}
                  placeholder={
                    daModal.decision === 'VALIDER'
                      ? 'Ex: Besoin vérifié sur chantier, bon pour transmission à la Direction.'
                      : 'Indiquez la raison du refus au Conducteur de Travaux...'
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDaModal(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-semibold rounded-xl text-white ${
                    daModal.decision === 'VALIDER' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {daModal.decision === 'VALIDER' ? 'Confirmer le Visa' : 'Confirmer le Refus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
