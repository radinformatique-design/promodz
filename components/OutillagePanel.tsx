'use client';

import React, { useMemo, useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  ArrowUpRight,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  UserCheck,
  Clock,
  Calendar
} from 'lucide-react';
import {
  Chantier,
  OutillageCategorie,
  OutillageEtat,
  OutillageMagasin
} from '../types/database';
import { useApp } from '../context/AppContext';

interface OutillagePanelProps {
  chantierIds: string[];
  chantiers: Chantier[];
  canManage: boolean;
  title?: string;
  subtitle?: string;
}

const CATEGORIE_LABELS: Record<OutillageCategorie, string> = {
  ELECTROPORTATIF: 'Électroportatif (Perceuse, Meuleuse...)',
  OUTILLAGE_MAIN: 'Outillage à main (Pelles, Truelles...)',
  MESURE_TOPO: 'Mesure & Topographie (Niveau, Laser...)',
  EPI_SECURITE: 'EPI & Sécurité (Harnais, Casques...)',
  LEVAGE_MANUTENTION: 'Levage & Manutention (Brouettes, Élingues...)',
  AUTRE: 'Autre outillage'
};

export const OutillagePanel: React.FC<OutillagePanelProps> = ({
  chantierIds,
  chantiers,
  canManage,
  title = 'Outillage du Chantier',
  subtitle
}) => {
  const {
    outillagesMagasin,
    mouvementsOutillage,
    ajouterOutillage,
    preterOutillage,
    retournerOutillage,
    supprimerOutillage
  } = useApp();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [subTab, setSubTab] = useState<'inventaire' | 'journal'>('inventaire');
  const [journalDateFilter, setJournalDateFilter] = useState<string>(todayStr);
  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Formulaire ajout outil
  const [showAddForm, setShowAddForm] = useState(false);
  const [newForm, setNewForm] = useState({
    chantier_id: chantierIds[0] || chantiers[0]?.id || '',
    code_outil: '',
    designation: '',
    categorie: 'ELECTROPORTATIF' as OutillageCategorie,
    marque_modele: '',
    numero_serie: '',
    quantite_totale: 1,
    etat: 'BON_ETAT' as OutillageEtat,
    emplacement_magasin: ''
  });

  // Formulaire prêt rapide
  const [pretTarget, setPretTarget] = useState<OutillageMagasin | null>(null);
  const [pretForm, setPretForm] = useState({
    beneficiaire_nom: '',
    quantite: 1,
    date_retour_prevue: '',
    observations: ''
  });

  const scopedOutils = useMemo(() => {
    return outillagesMagasin.filter(o => {
      if (chantierIds.length > 0 && !chantierIds.includes(o.chantier_id)) return false;
      if (catFilter !== 'ALL' && o.categorie !== catFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          o.designation.toLowerCase().includes(q) ||
          o.code_outil.toLowerCase().includes(q) ||
          (o.marque_modele || '').toLowerCase().includes(q) ||
          o.prets_actifs.some(p => p.beneficiaire_nom.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [outillagesMagasin, chantierIds, catFilter, searchTerm]);

  const scopedMouvements = useMemo(() => {
    return mouvementsOutillage.filter(m => {
      if (chantierIds.length > 0 && !chantierIds.includes(m.chantier_id)) return false;
      if (journalDateFilter && m.date !== journalDateFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          m.designation.toLowerCase().includes(q) ||
          m.code_outil.toLowerCase().includes(q) ||
          m.beneficiaire_nom.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [mouvementsOutillage, chantierIds, journalDateFilter, searchTerm]);

  const stats = useMemo(() => {
    const totalUnites = scopedOutils.reduce((acc, o) => acc + o.quantite_totale, 0);
    const dispoUnites = scopedOutils.reduce((acc, o) => acc + o.quantite_disponible, 0);
    const pretsEnCours = scopedOutils.reduce((acc, o) => acc + o.prets_actifs.reduce((s, p) => s + p.quantite, 0), 0);
    const aReparer = scopedOutils.filter(o => o.etat !== 'BON_ETAT').length;
    return { totalUnites, dispoUnites, pretsEnCours, aReparer };
  }, [scopedOutils]);

  const showMsg = (res: { success: boolean; message: string }) => {
    setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <div className="space-y-4">
      {/* En-tête */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">{title}</h3>
              {!canManage && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                  <Eye className="w-3 h-3" /> Consultation uniquement
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {subtitle ||
                (canManage
                  ? 'Gestion complète des outils, équipements portatifs, prêts aux équipes et retours magasin.'
                  : 'Consultation en lecture seule des outillages du chantier et des prêts en cours (géré par le Magasinier).')}
            </p>
          </div>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setNewForm(prev => ({
                ...prev,
                chantier_id: chantierIds[0] || chantiers[0]?.id || '',
                code_outil: `OUT-${String(outillagesMagasin.length + 1).padStart(3, '0')}`
              }));
              setShowAddForm(v => !v);
            }}
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> {showAddForm ? 'Fermer' : 'Ajouter un Outillage'}
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Unités</span>
          <span className="text-xl font-black text-slate-900">{stats.totalUnites}</span>
        </div>
        <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200">
          <span className="text-[10px] font-bold text-emerald-700 uppercase block">Disponibles Magasin</span>
          <span className="text-xl font-black text-emerald-700">{stats.dispoUnites}</span>
        </div>
        <div className="bg-indigo-50 p-3.5 rounded-2xl border border-indigo-200">
          <span className="text-[10px] font-bold text-indigo-700 uppercase block">Prêtés sur Chantier</span>
          <span className="text-xl font-black text-indigo-700">{stats.pretsEnCours}</span>
        </div>
        <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200">
          <span className="text-[10px] font-bold text-rose-700 uppercase block">À Réparer / HS</span>
          <span className="text-xl font-black text-rose-700">{stats.aReparer}</span>
        </div>
      </div>

      {/* Formulaire ajout (Magasinier uniquement) */}
      {canManage && showAddForm && (
        <form
          onSubmit={e => {
            e.preventDefault();
            const res = ajouterOutillage(newForm);
            showMsg(res);
            if (res.success) {
              setShowAddForm(false);
              setNewForm(prev => ({
                ...prev,
                designation: '',
                marque_modele: '',
                numero_serie: '',
                quantite_totale: 1,
                emplacement_magasin: ''
              }));
            }
          }}
          className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-4 text-xs"
        >
          <h4 className="font-bold text-amber-950 text-sm">Enregistrer un Nouvel Outillage</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Chantier *</label>
              <select
                required
                value={newForm.chantier_id}
                onChange={e => setNewForm(prev => ({ ...prev, chantier_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {chantiers
                  .filter(c => chantierIds.length === 0 || chantierIds.includes(c.id))
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.nom_projet}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Code Outil *</label>
              <input
                type="text"
                required
                value={newForm.code_outil}
                onChange={e => setNewForm(prev => ({ ...prev, code_outil: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Désignation *</label>
              <input
                type="text"
                required
                placeholder="Ex: Marteau-piqueur Bosch, Niveau laser..."
                value={newForm.designation}
                onChange={e => setNewForm(prev => ({ ...prev, designation: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Catégorie</label>
              <select
                value={newForm.categorie}
                onChange={e => setNewForm(prev => ({ ...prev, categorie: e.target.value as OutillageCategorie }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {Object.entries(CATEGORIE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Marque / Modèle</label>
              <input
                type="text"
                placeholder="Ex: Hilti TE-70"
                value={newForm.marque_modele}
                onChange={e => setNewForm(prev => ({ ...prev, marque_modele: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Quantité *</label>
              <input
                type="number"
                min={1}
                required
                value={newForm.quantite_totale}
                onChange={e => setNewForm(prev => ({ ...prev, quantite_totale: Number(e.target.value) || 1 }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">État initial</label>
              <select
                value={newForm.etat}
                onChange={e => setNewForm(prev => ({ ...prev, etat: e.target.value as OutillageEtat }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="BON_ETAT">Bon état</option>
                <option value="A_REPARER">À réparer</option>
                <option value="HORS_SERVICE">Hors service</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Emplacement Magasin</label>
              <input
                type="text"
                placeholder="Ex: Rayon B - Étagère 2"
                value={newForm.emplacement_magasin}
                onChange={e => setNewForm(prev => ({ ...prev, emplacement_magasin: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white font-bold"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              Enregistrer l'outillage
            </button>
          </div>
        </form>
      )}

      {/* Modale / Formulaire Prêt rapide (Magasinier) */}
      {canManage && pretTarget && (
        <form
          onSubmit={e => {
            e.preventDefault();
            const res = preterOutillage(
              pretTarget.id,
              pretForm.beneficiaire_nom,
              pretForm.quantite,
              pretForm.date_retour_prevue,
              pretForm.observations
            );
            showMsg(res);
            if (res.success) {
              setPretTarget(null);
              setPretForm({ beneficiaire_nom: '', quantite: 1, date_retour_prevue: '', observations: '' });
            }
          }}
          className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-950">
              Prêter / Sortir : {pretTarget.designation} (Disponible : {pretTarget.quantite_disponible})
            </span>
            <button type="button" onClick={() => setPretTarget(null)} className="text-slate-500 font-bold">
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Bénéficiaire (Ouvrier / Chef équipe) *"
              value={pretForm.beneficiaire_nom}
              onChange={e => setPretForm(prev => ({ ...prev, beneficiaire_nom: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
            <input
              type="number"
              min={1}
              max={pretTarget.quantite_disponible}
              required
              value={pretForm.quantite}
              onChange={e => setPretForm(prev => ({ ...prev, quantite: Number(e.target.value) || 1 }))}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
            <input
              type="date"
              value={pretForm.date_retour_prevue}
              onChange={e => setPretForm(prev => ({ ...prev, date_retour_prevue: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              Confirmer la sortie
            </button>
          </div>
        </form>
      )}

      {/* Sous-onglets : Inventaire vs Journal Quotidien */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSubTab('inventaire')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            subTab === 'inventaire'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" /> Inventaire & Sorties/Entrées en cours ({scopedOutils.length})
        </button>
        <button
          onClick={() => setSubTab('journal')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            subTab === 'journal'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> Journal Quotidien Entrées / Sorties ({scopedMouvements.length})
        </button>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Rechercher un outil, code, marque ou bénéficiaire..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        {subTab === 'inventaire' ? (
          <select
            value={catFilter}
            onChange={e => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
          >
            <option value="ALL">Toutes catégories</option>
            {Object.entries(CATEGORIE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={journalDateFilter}
              onChange={e => setJournalDateFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            />
            <button
              type="button"
              onClick={() => setJournalDateFilter(todayStr)}
              className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200"
            >
              Aujourd&apos;hui
            </button>
            <button
              type="button"
              onClick={() => setJournalDateFilter('')}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Tout voir
            </button>
          </div>
        )}
      </div>

      {/* Tableau Journal Quotidien */}
      {subTab === 'journal' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">Date & Heure</th>
                  <th className="py-3 px-4">Mouvement</th>
                  <th className="py-3 px-4">Outillage</th>
                  <th className="py-3 px-4 text-center">Qté</th>
                  <th className="py-3 px-4">Ouvrier / Bénéficiaire</th>
                  <th className="py-3 px-4">État / Opérateur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedMouvements.map(m => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-slate-800">{m.date}</span>{' '}
                      <span className="text-indigo-600 font-bold">{m.heure}</span>
                    </td>
                    <td className="py-3 px-4">
                      {m.type_mouvement === 'SORTIE' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                          <ArrowUpRight className="w-3 h-3" /> SORTIE TRAVAIL
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          <RotateCcw className="w-3 h-3" /> ENTRÉE / RETOUR
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] font-bold text-amber-700">{m.code_outil}</span>{' '}
                      <span className="font-bold text-slate-900">{m.designation}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{m.quantite}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{m.beneficiaire_nom}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {m.etat_outil && <span className="font-semibold">{m.etat_outil} • </span>}
                      <span>{m.operateur_nom}</span>
                    </td>
                  </tr>
                ))}
                {scopedMouvements.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Aucun mouvement d&apos;outillage enregistré {journalDateFilter ? `pour le ${journalDateFilter}` : ''}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tableau des outillages */}
      {subTab === 'inventaire' && (
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">Code & Désignation</th>
                <th className="py-3 px-4">Catégorie</th>
                <th className="py-3 px-4 text-center">Dispo / Total</th>
                <th className="py-3 px-4">État</th>
                <th className="py-3 px-4">Prêts en cours sur chantier</th>
                {canManage && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedOutils.map(o => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <span className="font-mono text-[11px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      {o.code_outil}
                    </span>
                    <div className="font-bold text-slate-900 mt-1">{o.designation}</div>
                    {(o.marque_modele || o.emplacement_magasin) && (
                      <div className="text-[11px] text-slate-500">
                        {o.marque_modele} {o.emplacement_magasin ? `• ${o.emplacement_magasin}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{CATEGORIE_LABELS[o.categorie] || o.categorie}</td>
                  <td className="py-3 px-4 text-center font-mono">
                    <span className={`font-black ${o.quantite_disponible > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {o.quantite_disponible}
                    </span>{' '}
                    <span className="text-slate-400">/ {o.quantite_totale}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        o.etat === 'BON_ETAT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : o.etat === 'A_REPARER'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {o.etat === 'BON_ETAT' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : o.etat === 'A_REPARER' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      {o.etat === 'BON_ETAT' ? 'Bon état' : o.etat === 'A_REPARER' ? 'À réparer' : 'Hors service'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {o.prets_actifs.length === 0 ? (
                      <span className="text-slate-400 italic">En magasin</span>
                    ) : (
                      <div className="space-y-1.5">
                        {o.prets_actifs.map(p => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 bg-indigo-50/70 border border-indigo-100 rounded-lg px-2 py-1"
                          >
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>
                                <strong>{p.beneficiaire_nom}</strong> ({p.quantite} u. • sorti {p.date_sortie}
                                {p.heure_sortie ? ` à ${p.heure_sortie}` : ''})
                              </span>
                            </div>
                            {canManage && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => showMsg(retournerOutillage(o.id, p.id, 'BON_ETAT'))}
                                  title="Retour bon état"
                                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1"
                                >
                                  <RotateCcw className="w-3 h-3" /> Retour OK
                                </button>
                                <button
                                  onClick={() => showMsg(retournerOutillage(o.id, p.id, 'A_REPARER'))}
                                  title="Retour à réparer"
                                  className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10px] font-bold"
                                >
                                  À réparer
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  {canManage && (
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          disabled={o.quantite_disponible <= 0}
                          onClick={() => {
                            setPretTarget(o);
                            setPretForm({
                              beneficiaire_nom: '',
                              quantite: 1,
                              date_retour_prevue: todayStr,
                              observations: ''
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-[11px] flex items-center gap-1"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" /> Sortie Jour
                        </button>
                        <button
                          onClick={() => showMsg(supprimerOutillage(o.id))}
                          title="Supprimer"
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {scopedOutils.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="py-10 text-center text-slate-400">
                    Aucun outillage enregistré pour ce chantier.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
};
