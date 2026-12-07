'use client';

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Search,
  Download,
  Printer,
  Users,
  Clock,
  Eye,
  X,
  HardHat,
  Briefcase,
  Table as TableIcon,
  CalendarDays,
  Plus,
  Trash2,
  Sparkles,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { Chantier, Employe, PointageLigne, PointageStatut, Utilisateur } from '../types/database';
import {
  getDatesInRange,
  getDayTypeInfo,
  mergeAllPersonnelWithSiteUsers
} from '../lib/pointageHelpers';

interface PointageMensuelPanelProps {
  pointages: PointageLigne[];
  employes: Employe[];
  utilisateurs?: Utilisateur[];
  chantiers: Chantier[];
  title?: string;
  subtitle?: string;
  canVisaMensuel?: boolean;
  visaChantierId?: string;
  visaAuthorName?: string;
  onVisaMensuel?: (mois: string, chantierId: string) => void;
}

const STATUT_BADGES: Record<string, { label: string; short: string; cls: string; cellCls: string }> = {
  PRESENT: {
    label: 'Présent',
    short: 'P',
    cls: 'bg-emerald-100 text-emerald-800',
    cellCls: 'bg-emerald-100/90 text-emerald-900 font-bold'
  },
  RETARD: {
    label: 'Retard',
    short: 'R',
    cls: 'bg-amber-100 text-amber-800',
    cellCls: 'bg-amber-100/90 text-amber-900 font-bold'
  },
  ABSENT_INJUSTIFIE: {
    label: 'Abs. Injustifiée',
    short: 'AI',
    cls: 'bg-rose-100 text-rose-800',
    cellCls: 'bg-rose-100/90 text-rose-900 font-bold'
  },
  ABSENT_JUSTIFIE: {
    label: 'Abs. Justifiée',
    short: 'AJ',
    cls: 'bg-blue-100 text-blue-800',
    cellCls: 'bg-blue-100/90 text-blue-900 font-bold'
  },
  CONGE: {
    label: 'Congé',
    short: 'C',
    cls: 'bg-purple-100 text-purple-800',
    cellCls: 'bg-purple-100/90 text-purple-900 font-bold'
  },
  MALADIE: {
    label: 'Maladie',
    short: 'M',
    cls: 'bg-cyan-100 text-cyan-800',
    cellCls: 'bg-cyan-100/90 text-cyan-900 font-bold'
  }
};

function getMonthBounds(ym: string): { start: string; end: string } {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      start: first.toISOString().split('T')[0],
      end: last.toISOString().split('T')[0]
    };
  }
  const first = `${yStr}-${mStr.padStart(2, '0')}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${yStr}-${mStr.padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start: first, end };
}

export const PointageMensuelPanel: React.FC<PointageMensuelPanelProps> = ({
  pointages,
  employes,
  utilisateurs = [],
  chantiers,
  title = 'Pointage Mensuel & Période Configurable',
  subtitle = 'Grille complète du 1er au dernier jour du mois (ou Du / Au) avec marquage des week-ends (Ven/Sam) et jours fériés.',
  canVisaMensuel = false,
  visaChantierId,
  visaAuthorName = 'Chef de Projet',
  onVisaMensuel
}) => {
  const currentMonth = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const initialBounds = useMemo(() => getMonthBounds(currentMonth), [currentMonth]);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [dateFrom, setDateFrom] = useState<string>(initialBounds.start);
  const [dateTo, setDateTo] = useState<string>(initialBounds.end);
  const [chantierFilter, setChantierFilter] = useState<string>('ALL');
  const [statutFilter, setStatutFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [viewMode, setViewMode] = useState<'matrix' | 'summary' | 'details'>('matrix');
  const [detailEmployeId, setDetailEmployeId] = useState<string | null>(null);

  // Jours fériés mobiles personnalisables (ex: Aïd, Achoura, Mawlid)
  const [customHolidays, setCustomHolidays] = useState<Record<string, string>>({});

  // Visas de fin de mois du Chef de Projet (clé: `${chantierId}|${YYYY-MM}`)
  const [monthlyVisas, setMonthlyVisas] = useState<
    Record<string, { visePar: string; dateVisa: string; mois: string; chantierId: string }>
  >(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('batiprom_pointage_visas_cp');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return {};
  });

  const activeVisaChantierId =
    visaChantierId || (chantierFilter !== 'ALL' ? chantierFilter : chantiers.length === 1 ? chantiers[0].id : '');
  const activeVisaMonth = selectedMonth || dateFrom.slice(0, 7);
  const currentVisaKey = activeVisaChantierId && activeVisaMonth ? `${activeVisaChantierId}|${activeVisaMonth}` : '';
  const currentVisa = currentVisaKey ? monthlyVisas[currentVisaKey] : undefined;

  const handleViserFinDeMois = () => {
    if (!activeVisaChantierId || !activeVisaMonth) return;
    const entry = {
      visePar: visaAuthorName,
      dateVisa: new Date().toLocaleDateString('fr-DZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      mois: activeVisaMonth,
      chantierId: activeVisaChantierId
    };
    const next = { ...monthlyVisas, [currentVisaKey]: entry };
    setMonthlyVisas(next);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('batiprom_pointage_visas_cp', JSON.stringify(next));
      } catch {}
    }
    onVisaMensuel?.(activeVisaMonth, activeVisaChantierId);
  };
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayLabel, setNewHolidayLabel] = useState('');
  const [showHolidayForm, setShowHolidayForm] = useState(false);

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate) return;
    setCustomHolidays(prev => ({
      ...prev,
      [newHolidayDate]: newHolidayLabel.trim() || 'Jour Férié'
    }));
    setNewHolidayDate('');
    setNewHolidayLabel('');
    setShowHolidayForm(false);
  };

  const handleRemoveHoliday = (dateStr: string) => {
    setCustomHolidays(prev => {
      const next = { ...prev };
      delete next[dateStr];
      return next;
    });
  };

  const handleMonthChange = (ym: string) => {
    setSelectedMonth(ym);
    if (ym) {
      const bounds = getMonthBounds(ym);
      setDateFrom(bounds.start);
      setDateTo(bounds.end);
    }
  };

  const applyPreset = (preset: 'this_month' | 'prev_month' | 'last_7' | 'last_15') => {
    const now = new Date();
    if (preset === 'this_month') {
      handleMonthChange(now.toISOString().slice(0, 7));
    } else if (preset === 'prev_month') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      handleMonthChange(`${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`);
    } else if (preset === 'last_7' || preset === 'last_15') {
      const days = preset === 'last_7' ? 6 : 14;
      const start = new Date(now);
      start.setDate(now.getDate() - days);
      setSelectedMonth('');
      setDateFrom(start.toISOString().split('T')[0]);
      setDateTo(now.toISOString().split('T')[0]);
    }
  };

  const chantierMap = useMemo(() => {
    const m = new Map<string, string>();
    m.set('siege', 'Siège Social & Admin');
    chantiers.forEach(c => m.set(c.id, `${c.code_chantier} — ${c.nom_projet}`));
    return m;
  }, [chantiers]);

  const getSiteLabel = (siteId: string) => chantierMap.get(siteId) || siteId;

  // Fusionner employés RH + encadrement chantier (Conducteur, Magasinier, Métreur)
  const allPersonnel = useMemo(
    () => mergeAllPersonnelWithSiteUsers(employes, utilisateurs),
    [employes, utilisateurs]
  );

  // Personnel filtré selon l'affectation et la recherche
  const scopedPersonnel = useMemo(() => {
    return allPersonnel.filter(emp => {
      if (chantierFilter === 'SIEGE' && emp.chantier_actuel_id !== 'siege') return false;
      if (chantierFilter === 'CHANTIERS' && emp.chantier_actuel_id === 'siege') return false;
      if (
        chantierFilter !== 'ALL' &&
        chantierFilter !== 'SIEGE' &&
        chantierFilter !== 'CHANTIERS' &&
        emp.chantier_actuel_id !== chantierFilter
      ) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const fullName = `${emp.prenom} ${emp.nom}`.toLowerCase();
        const mat = (emp.matricule || '').toLowerCase();
        const qual = (emp.qualification || '').toLowerCase();
        const site = getSiteLabel(emp.chantier_actuel_id).toLowerCase();
        if (!fullName.includes(q) && !mat.includes(q) && !qual.includes(q) && !site.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [allPersonnel, chantierFilter, searchTerm, chantierMap]);

  // Jours du calendrier du dateFrom au dateTo
  const calendarDays = useMemo(() => {
    const dates = getDatesInRange(dateFrom, dateTo, 62);
    return dates.map(d => getDayTypeInfo(d, customHolidays));
  }, [dateFrom, dateTo, customHolidays]);

  const weekendAndHolidayCounts = useMemo(() => {
    const weekends = calendarDays.filter(d => d.isWeekend).length;
    const holidays = calendarDays.filter(d => d.isHoliday).length;
    const ouvrables = calendarDays.filter(d => !d.isWeekend && !d.isHoliday).length;
    return { total: calendarDays.length, weekends, holidays, ouvrables };
  }, [calendarDays]);

  // Pointages filtrés par période (Du / Au), chantier, statut et recherche
  const filteredPointages = useMemo(() => {
    return pointages
      .filter(p => {
        if (dateFrom && p.date < dateFrom) return false;
        if (dateTo && p.date > dateTo) return false;

        if (chantierFilter === 'SIEGE' && p.chantier_id !== 'siege') return false;
        if (chantierFilter === 'CHANTIERS' && p.chantier_id === 'siege') return false;
        if (
          chantierFilter !== 'ALL' &&
          chantierFilter !== 'SIEGE' &&
          chantierFilter !== 'CHANTIERS' &&
          p.chantier_id !== chantierFilter
        ) {
          return false;
        }

        if (statutFilter !== 'ALL' && p.statut !== statutFilter) return false;

        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const empName = p.employe_nom.toLowerCase();
          const mat = (p.employe_matricule || '').toLowerCase();
          const site = getSiteLabel(p.chantier_id).toLowerCase();
          if (!empName.includes(q) && !mat.includes(q) && !site.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [pointages, dateFrom, dateTo, chantierFilter, statutFilter, searchTerm, chantierMap]);

  // Index rapide (employe_id + date -> PointageLigne)
  const pointageByEmpDate = useMemo(() => {
    const map = new Map<string, PointageLigne>();
    filteredPointages.forEach(p => {
      map.set(`${p.employe_id}|${p.date}`, p);
    });
    return map;
  }, [filteredPointages]);

  // Synthèse mensuelle / périodique incluant TOUS les employés du périmètre (même non encore pointés)
  const employeSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        employe_id: string;
        employe_nom: string;
        employe_matricule: string;
        qualification: string;
        chantier_id: string;
        presents: number;
        retards: number;
        minutes_retard: number;
        abs_injust: number;
        abs_just_conges: number;
        heures_totales: number;
        heures_we_jf: number;
        jours_we_jf_travailles: number;
        jours_pointes: number;
      }
    >();

    // Pré-remplir avec tout le personnel actif du périmètre (Conducteur, Magasinier, Métreur, Ouvriers)
    scopedPersonnel.forEach(emp => {
      map.set(emp.id, {
        employe_id: emp.id,
        employe_nom: `${emp.prenom} ${emp.nom}`,
        employe_matricule: emp.matricule,
        qualification: emp.qualification || emp.categorie,
        chantier_id: emp.chantier_actuel_id,
        presents: 0,
        retards: 0,
        minutes_retard: 0,
        abs_injust: 0,
        abs_just_conges: 0,
        heures_totales: 0,
        heures_we_jf: 0,
        jours_we_jf_travailles: 0,
        jours_pointes: 0
      });
    });

    // Ajouter les pointages existants
    filteredPointages.forEach(p => {
      if (!map.has(p.employe_id)) {
        map.set(p.employe_id, {
          employe_id: p.employe_id,
          employe_nom: p.employe_nom,
          employe_matricule: p.employe_matricule,
          qualification: p.employe_categorie,
          chantier_id: p.chantier_id,
          presents: 0,
          retards: 0,
          minutes_retard: 0,
          abs_injust: 0,
          abs_just_conges: 0,
          heures_totales: 0,
          heures_we_jf: 0,
          jours_we_jf_travailles: 0,
          jours_pointes: 0
        });
      }
      const row = map.get(p.employe_id)!;
      const dayInfo = getDayTypeInfo(p.date, customHolidays);
      row.jours_pointes += 1;
      row.heures_totales += p.heures_travaillees || 0;
      row.minutes_retard += p.minutes_retard || 0;

      if ((dayInfo.isWeekend || dayInfo.isHoliday) && (p.statut === 'PRESENT' || p.statut === 'RETARD')) {
        row.heures_we_jf += p.heures_travaillees || 0;
        row.jours_we_jf_travailles += 1;
      }

      if (p.statut === 'PRESENT') row.presents += 1;
      else if (p.statut === 'RETARD') row.retards += 1;
      else if (p.statut === 'ABSENT_INJUSTIFIE') row.abs_injust += 1;
      else row.abs_just_conges += 1;
    });

    return Array.from(map.values()).sort((a, b) => a.employe_nom.localeCompare(b.employe_nom));
  }, [scopedPersonnel, filteredPointages, customHolidays]);

  const periodStats = useMemo(() => {
    const totalRecords = filteredPointages.length;
    const presents = filteredPointages.filter(p => p.statut === 'PRESENT').length;
    const retards = filteredPointages.filter(p => p.statut === 'RETARD').length;
    const absInjust = filteredPointages.filter(p => p.statut === 'ABSENT_INJUSTIFIE').length;
    const absJust = filteredPointages.filter(p =>
      ['ABSENT_JUSTIFIE', 'CONGE', 'MALADIE'].includes(p.statut)
    ).length;
    const totalHeures = filteredPointages.reduce((acc, p) => acc + (p.heures_travaillees || 0), 0);
    const tauxPresence = totalRecords > 0 ? Math.round(((presents + retards) / totalRecords) * 100) : 0;

    return {
      totalRecords,
      presents,
      retards,
      absInjust,
      absJust,
      totalHeures: Math.round(totalHeures * 10) / 10,
      tauxPresence,
      employesCount: employeSummaries.length
    };
  }, [filteredPointages, employeSummaries.length]);

  const detailEmployePointages = useMemo(() => {
    if (!detailEmployeId) return [];
    return filteredPointages.filter(p => p.employe_id === detailEmployeId);
  }, [filteredPointages, detailEmployeId]);

  const detailEmployeInfo = useMemo(() => {
    if (!detailEmployeId) return null;
    return employeSummaries.find(e => e.employe_id === detailEmployeId) || null;
  }, [detailEmployeId, employeSummaries]);

  const handleExportCSV = () => {
    const escapeCsv = (val: string | number | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;

    if (viewMode === 'matrix') {
      const dayHeaders = calendarDays.map(d =>
        `${d.dayNum}/${d.date.slice(5, 7)}${d.isHoliday ? ' (JF)' : d.isWeekend ? ' (WE)' : ''}`
      );
      const headers = ['Matricule', 'Employe', 'Poste', 'Affectation', ...dayHeaders, 'P', 'R', 'Abs', 'Heures'];
      const rows = employeSummaries.map(row => {
        const cells = calendarDays.map(d => {
          const ptg = pointageByEmpDate.get(`${row.employe_id}|${d.date}`);
          if (ptg) return STATUT_BADGES[ptg.statut]?.short || ptg.statut;
          if (d.isHoliday) return 'JF';
          if (d.isWeekend) return 'WE';
          return '-';
        });
        return [
          row.employe_matricule,
          row.employe_nom,
          row.qualification,
          getSiteLabel(row.chantier_id),
          ...cells,
          row.presents,
          row.retards,
          row.abs_injust + row.abs_just_conges,
          Math.round(row.heures_totales * 10) / 10
        ]
          .map(escapeCsv)
          .join(';');
      });
      const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `grille_pointage_${dateFrom}_au_${dateTo}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (viewMode === 'summary') {
      const headers = [
        'Matricule',
        'Employe',
        'Poste',
        'Affectation',
        'Periode Du',
        'Periode Au',
        'Jours Pointes',
        'Presents',
        'Retards',
        'Minutes Retard',
        'Absences Injustifiees',
        'Conges / Absences Justifiees',
        'Total Heures Travaillees',
        'Taux Presence (%)'
      ];
      const rows = employeSummaries.map(r => {
        const taux =
          r.jours_pointes > 0 ? Math.round(((r.presents + r.retards) / r.jours_pointes) * 100) : 0;
        return [
          r.employe_matricule,
          r.employe_nom,
          r.qualification,
          getSiteLabel(r.chantier_id),
          dateFrom,
          dateTo,
          r.jours_pointes,
          r.presents,
          r.retards,
          r.minutes_retard,
          r.abs_injust,
          r.abs_just_conges,
          r.heures_totales,
          `${taux}%`
        ]
          .map(escapeCsv)
          .join(';');
      });
      const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pointage_synthese_${dateFrom}_au_${dateTo}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const headers = [
        'Date',
        'Type Jour',
        'Affectation',
        'Matricule',
        'Employe',
        'Statut',
        'Arrivee',
        'Depart',
        'Heures Travaillees',
        'Retard (min)',
        'Observations',
        'Saisi par'
      ];
      const rows = filteredPointages.map(p => {
        const dayInfo = getDayTypeInfo(p.date, customHolidays);
        const dayType = dayInfo.isHoliday
          ? `Jour Férié (${dayInfo.holidayName})`
          : dayInfo.isWeekend
            ? 'Week-end'
            : 'Ouvrable';
        return [
          p.date,
          dayType,
          getSiteLabel(p.chantier_id),
          p.employe_matricule,
          p.employe_nom,
          STATUT_BADGES[p.statut]?.label || p.statut,
          p.heure_arrivee || '-',
          p.heure_depart || '-',
          p.heures_travaillees,
          p.minutes_retard,
          p.observations || '',
          p.saisi_par_nom
        ]
          .map(escapeCsv)
          .join(';');
      });
      const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pointage_detail_${dateFrom}_au_${dateTo}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* En-tête + Actions Export */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowHolidayForm(v => !v)}
            className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-purple-200 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Jour Férié Mobile
          </button>
          <button
            onClick={handleExportCSV}
            disabled={employeSummaries.length === 0}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Paie (CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimer
          </button>
        </div>
      </div>

      {/* Bandeau Visa Fin de Mois (Chef de Projet) */}
      {(canVisaMensuel || currentVisa) && activeVisaChantierId && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            currentVisa
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-indigo-50 border-indigo-200 text-indigo-900'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                currentVisa ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
              }`}
            >
              {currentVisa ? <CheckCircle2 className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm">
                {currentVisa
                  ? `Pointage du mois (${activeVisaMonth}) visé par le Chef de Projet`
                  : `Visa Fin de Mois — Chef de Projet (${activeVisaMonth})`}
              </div>
              <div className="text-xs opacity-80 mt-0.5">
                {currentVisa
                  ? `Visé par ${currentVisa.visePar} le ${currentVisa.dateVisa}. Prêt pour la paie RH.`
                  : 'La saisie quotidienne appartient aux Conducteurs de Travaux. Vérifiez la grille du mois puis apposez votre visa de fin de mois.'}
              </div>
            </div>
          </div>

          {canVisaMensuel && !currentVisa && (
            <button
              onClick={handleViserFinDeMois}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              Viser le pointage du mois ({activeVisaMonth})
            </button>
          )}
        </div>
      )}

      {/* Formulaire rapide d'ajout de Jour Férié Mobile (Aïd, Achoura, etc.) */}
      {showHolidayForm && (
        <form
          onSubmit={handleAddHoliday}
          className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4 flex flex-wrap items-end gap-3 text-xs animate-in fade-in duration-200"
        >
          <div>
            <label className="block text-[10px] font-bold uppercase text-purple-800 mb-1">
              Date du Jour Férié *
            </label>
            <input
              type="date"
              required
              value={newHolidayDate}
              onChange={e => setNewHolidayDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-purple-200 bg-white font-mono text-xs"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold uppercase text-purple-800 mb-1">
              Libellé (ex: Aïd El-Fitr, Aïd El-Adha...)
            </label>
            <input
              type="text"
              value={newHolidayLabel}
              onChange={e => setNewHolidayLabel(e.target.value)}
              placeholder="Ex: Aïd El-Fitr (1er jour)"
              className="w-full px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold cursor-pointer"
          >
            Marquer Férié
          </button>
          {Object.keys(customHolidays).length > 0 && (
            <div className="w-full flex flex-wrap gap-1.5 pt-2 border-t border-purple-200/70">
              {Object.entries(customHolidays).map(([dt, lbl]) => (
                <span
                  key={dt}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-purple-200 text-[11px] font-semibold text-purple-900"
                >
                  {dt} — {lbl}
                  <button
                    type="button"
                    onClick={() => handleRemoveHoliday(dt)}
                    className="text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </form>
      )}

      {/* Barre de configuration Période (Mois / Du -> Au / Raccourcis) + Filtres */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500 mr-1">Période rapide :</span>
            <button
              onClick={() => applyPreset('this_month')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              Mois en cours
            </button>
            <button
              onClick={() => applyPreset('prev_month')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              Mois précédent
            </button>
            <button
              onClick={() => applyPreset('last_15')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              15 derniers jours
            </button>
            <button
              onClick={() => applyPreset('last_7')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              7 derniers jours
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
              Du <span className="font-mono font-bold">{dateFrom}</span> au{' '}
              <span className="font-mono font-bold">{dateTo}</span> ({weekendAndHolidayCounts.total} j :{' '}
              {weekendAndHolidayCounts.ouvrables} ouvr. • {weekendAndHolidayCounts.weekends} WE •{' '}
              {weekendAndHolidayCounts.holidays} JF)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Mois</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={e => handleMonthChange(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Du (date début)</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => {
                setSelectedMonth('');
                setDateFrom(e.target.value);
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Au (date fin)</label>
            <input
              type="date"
              value={dateTo}
              onChange={e => {
                setSelectedMonth('');
                setDateTo(e.target.value);
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Affectation</label>
            <select
              value={chantierFilter}
              onChange={e => setChantierFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs text-slate-800"
            >
              <option value="ALL">Tout (Siège + Chantiers)</option>
              <option value="SIEGE">Siège Social uniquement</option>
              <option value="CHANTIERS">Tous les Chantiers</option>
              {chantiers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.code_chantier} — {c.nom_projet}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Statut</label>
            <select
              value={statutFilter}
              onChange={e => setStatutFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs text-slate-800"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="PRESENT">Présent</option>
              <option value="RETARD">Retard</option>
              <option value="ABSENT_INJUSTIFIE">Absence Injustifiée</option>
              <option value="ABSENT_JUSTIFIE">Absence Justifiée</option>
              <option value="CONGE">Congé</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Employé / Poste</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Nom, matricule, poste..."
                className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* KPI Période */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-slate-400 uppercase font-bold">Effectif Total</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{periodStats.employesCount}</div>
          <div className="text-[10px] text-slate-500">{periodStats.totalRecords} pointage(s) saisis</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-emerald-600 uppercase font-bold">Présences</div>
          <div className="text-xl font-black text-emerald-600 mt-0.5">{periodStats.presents}</div>
          <div className="text-[10px] text-slate-500">Jours normaux</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-amber-600 uppercase font-bold">Retards</div>
          <div className="text-xl font-black text-amber-600 mt-0.5">{periodStats.retards}</div>
          <div className="text-[10px] text-slate-500">Arrivées tardives</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-rose-600 uppercase font-bold">Abs. Injustifiées</div>
          <div className="text-xl font-black text-rose-600 mt-0.5">{periodStats.absInjust}</div>
          <div className="text-[10px] text-slate-500">À retenir sur paie</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-purple-600 uppercase font-bold">Congés / Just.</div>
          <div className="text-xl font-black text-purple-600 mt-0.5">{periodStats.absJust}</div>
          <div className="text-[10px] text-slate-500">Absences autorisées</div>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-indigo-600 uppercase font-bold">Total Heures</div>
          <div className="text-xl font-black text-indigo-600 mt-0.5">{periodStats.totalHeures}h</div>
          <div className="text-[10px] text-slate-500">Présence : {periodStats.tauxPresence}%</div>
        </div>
      </div>

      {/* Sélecteur de Vue + Légende */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setViewMode('matrix')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'matrix' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 text-purple-600" />
            Grille du Mois (1er → Fin)
          </button>
          <button
            onClick={() => setViewMode('summary')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'summary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-purple-600" />
            Synthèse Paie ({employeSummaries.length})
          </button>
          <button
            onClick={() => setViewMode('details')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'details' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5 text-purple-600" />
            Détail Jour par Jour ({filteredPointages.length})
          </button>
        </div>

        {/* Légende WE / JF */}
        {viewMode === 'matrix' && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">P = Présent</span>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">R = Retard</span>
            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">AI = Abs. Injust.</span>
            <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800">C = Congé</span>
            <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">WE = Week-end (Ven/Sam)</span>
            <span className="px-2 py-0.5 rounded bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-300">
              JF = Jour Férié
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-fuchsia-400">
              P* = Travaillé en WE / JF
            </span>
          </div>
        )}
      </div>

      {/* CONTENU PRINCIPAL */}
      {employeSummaries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2 shadow-xs">
          <Clock className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Aucun employé trouvé pour cette sélection</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Modifiez le filtre d'affectation ou la recherche pour afficher la liste du personnel.
          </p>
        </div>
      ) : viewMode === 'matrix' ? (
        /* VUE 1 : GRILLE CALENDRIER DU 1ER AU DERNIER JOUR DU MOIS */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-600">
                  <th className="py-2.5 px-3 sticky left-0 z-10 bg-slate-50 border-r border-slate-200 min-w-[180px]">
                    Employé & Poste
                  </th>
                  {calendarDays.map(d => (
                    <th
                      key={d.date}
                      title={
                        d.isHoliday
                          ? `${d.date} — Jour Férié : ${d.holidayName}`
                          : d.isWeekend
                            ? `${d.date} — Week-end`
                            : d.date
                      }
                      className={`py-2 px-1 text-center min-w-[28px] border-r border-slate-100 ${
                        d.isHoliday
                          ? 'bg-fuchsia-100 text-fuchsia-900'
                          : d.isWeekend
                            ? 'bg-slate-200/80 text-slate-600'
                            : ''
                      }`}
                    >
                      <div className="text-[9px] uppercase opacity-75">{d.weekdayShort}</div>
                      <div className="font-mono font-black">{d.dayNum}</div>
                      {d.isHoliday && <div className="text-[8px] font-black text-fuchsia-700">JF</div>}
                      {!d.isHoliday && d.isWeekend && (
                        <div className="text-[8px] font-bold text-slate-500">WE</div>
                      )}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-center bg-emerald-50 text-emerald-800 border-l border-slate-200">
                    P
                  </th>
                  <th className="py-2 px-2 text-center bg-amber-50 text-amber-800">R</th>
                  <th className="py-2 px-2 text-center bg-rose-50 text-rose-800">Abs</th>
                  <th className="py-2 px-2 text-right bg-indigo-50 text-indigo-900">Heures</th>
                  <th className="py-2 px-2 text-right bg-fuchsia-50 text-fuchsia-900 whitespace-nowrap" title="Heures travaillées les week-ends ou jours fériés">
                    dont WE/JF
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeSummaries.map(row => (
                  <tr key={row.employe_id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 sticky left-0 z-10 bg-white border-r border-slate-200">
                      <div className="font-bold text-slate-900 truncate max-w-[175px]">{row.employe_nom}</div>
                      <div className="text-[9px] text-slate-500 truncate max-w-[175px]">
                        <span className="font-mono">{row.employe_matricule}</span> • {row.qualification}
                      </div>
                    </td>

                    {calendarDays.map(d => {
                      const ptg = pointageByEmpDate.get(`${row.employe_id}|${d.date}`);
                      if (ptg) {
                        const badge = STATUT_BADGES[ptg.statut];
                        const workedSpecial =
                          (d.isWeekend || d.isHoliday) &&
                          (ptg.statut === 'PRESENT' || ptg.statut === 'RETARD');
                        return (
                          <td
                            key={d.date}
                            title={`${d.date}${d.isHoliday ? ` (Jour Férié : ${d.holidayName})` : d.isWeekend ? ' (Week-end)' : ''} — ${badge?.label || ptg.statut} (${ptg.heures_travaillees}h)`}
                            className={`py-1.5 px-0.5 text-center border-r border-slate-100 text-[10px] ${
                              badge?.cellCls || 'bg-slate-100 text-slate-700'
                            } ${workedSpecial ? 'ring-1 ring-inset ring-fuchsia-500' : ''}`}
                          >
                            {badge?.short || '?'}
                            {workedSpecial ? '*' : ''}
                          </td>
                        );
                      }

                      if (d.isHoliday) {
                        return (
                          <td
                            key={d.date}
                            title={`${d.date} — Jour Férié : ${d.holidayName}`}
                            className="py-1.5 px-0.5 text-center border-r border-fuchsia-200/70 bg-fuchsia-50 text-fuchsia-700 text-[9px] font-bold"
                          >
                            JF
                          </td>
                        );
                      }

                      if (d.isWeekend) {
                        return (
                          <td
                            key={d.date}
                            title={`${d.date} — Week-end`}
                            className="py-1.5 px-0.5 text-center border-r border-slate-200/60 bg-slate-100 text-slate-400 text-[9px] font-semibold"
                          >
                            WE
                          </td>
                        );
                      }

                      return (
                        <td
                          key={d.date}
                          title={`${d.date} — Non pointé`}
                          className="py-1.5 px-0.5 text-center border-r border-slate-100 text-slate-300"
                        >
                          ·
                        </td>
                      );
                    })}

                    <td className="py-2 px-2 text-center font-bold text-emerald-700 bg-emerald-50/40 border-l border-slate-200">
                      {row.presents}
                    </td>
                    <td className="py-2 px-2 text-center font-bold text-amber-700 bg-amber-50/40">
                      {row.retards}
                    </td>
                    <td className="py-2 px-2 text-center font-bold text-rose-700 bg-rose-50/40">
                      {row.abs_injust + row.abs_just_conges}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-indigo-900 bg-indigo-50/40 whitespace-nowrap">
                      {Math.round(row.heures_totales * 10) / 10}h
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-fuchsia-800 bg-fuchsia-50/40 whitespace-nowrap">
                      {row.heures_we_jf > 0 ? `${Math.round(row.heures_we_jf * 10) / 10}h` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'summary' ? (
        /* VUE 2 : SYNTHÈSE MENSUELLE / PÉRIODE PAR EMPLOYÉ */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Employé & Poste</th>
                  <th className="py-3 px-4">Affectation</th>
                  <th className="py-3 px-3 text-center">Jours Pointés</th>
                  <th className="py-3 px-3 text-center text-emerald-700">Présents</th>
                  <th className="py-3 px-3 text-center text-amber-700">Retards</th>
                  <th className="py-3 px-3 text-center text-rose-700">Abs. Injust.</th>
                  <th className="py-3 px-3 text-center text-purple-700">Congés / Just.</th>
                  <th className="py-3 px-3 text-right">Heures Cumulées</th>
                  <th className="py-3 px-3 text-right text-fuchsia-800">Dont WE / JF</th>
                  <th className="py-3 px-3 text-center">Taux</th>
                  <th className="py-3 px-4 text-right">Détail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeSummaries.map(row => {
                  const taux =
                    row.jours_pointes > 0
                      ? Math.round(((row.presents + row.retards) / row.jours_pointes) * 100)
                      : 0;
                  return (
                    <tr key={row.employe_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{row.employe_nom}</div>
                        <div className="text-[10px] text-slate-400">
                          <span className="font-mono">{row.employe_matricule}</span> • {row.qualification}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            row.chantier_id === 'siege'
                              ? 'bg-indigo-50 text-indigo-800'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {row.chantier_id === 'siege' ? (
                            <Briefcase className="w-3 h-3" />
                          ) : (
                            <HardHat className="w-3 h-3" />
                          )}
                          {getSiteLabel(row.chantier_id)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">{row.jours_pointes} j</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-700">{row.presents}</td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-amber-700">{row.retards}</span>
                        {row.minutes_retard > 0 && (
                          <span className="text-[10px] text-slate-400 block">({row.minutes_retard} min)</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            row.abs_injust > 0 ? 'bg-rose-100 text-rose-800' : 'text-slate-400'
                          }`}
                        >
                          {row.abs_injust}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-purple-700">
                        {row.abs_just_conges}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {Math.round(row.heures_totales * 10) / 10} h
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-fuchsia-800">
                        {row.heures_we_jf > 0 ? `${Math.round(row.heures_we_jf * 10) / 10} h (${row.jours_we_jf_travailles}j)` : '—'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            taux >= 90
                              ? 'bg-emerald-100 text-emerald-800'
                              : taux >= 75
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {row.jours_pointes > 0 ? `${taux}%` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setDetailEmployeId(row.employe_id)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Fiche
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VUE 3 : DÉTAIL JOUR PAR JOUR */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Date & Type Jour</th>
                  <th className="py-3 px-4">Affectation</th>
                  <th className="py-3 px-4">Employé & Matricule</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Horaires</th>
                  <th className="py-3 px-4 text-right">Heures</th>
                  <th className="py-3 px-4">Observations</th>
                  <th className="py-3 px-4">Saisi par</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPointages.map(ptg => {
                  const badge = STATUT_BADGES[ptg.statut] || {
                    label: ptg.statut,
                    cls: 'bg-slate-100 text-slate-700'
                  };
                  const dayInfo = getDayTypeInfo(ptg.date, customHolidays);
                  return (
                    <tr key={ptg.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">{ptg.date}</div>
                        {dayInfo.isHoliday && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-100 text-fuchsia-800 font-bold">
                            Férié : {dayInfo.holidayName}
                          </span>
                        )}
                        {!dayInfo.isHoliday && dayInfo.isWeekend && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                            Week-end
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                        {getSiteLabel(ptg.chantier_id)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-slate-800">{ptg.employe_nom}</div>
                        <div className="text-[10px] font-mono text-slate-400">{ptg.employe_matricule}</div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {ptg.heure_arrivee || '--:--'} → {ptg.heure_depart || '--:--'}
                        {(ptg.minutes_retard ?? 0) > 0 && (
                          <span className="ml-1 text-[10px] text-amber-700 font-bold">
                            (+{ptg.minutes_retard}m)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                        {ptg.heures_travaillees} h
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">
                        {ptg.observations || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{ptg.saisi_par_nom}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALE DÉTAIL EMPLOYÉ SUR LA PÉRIODE */}
      {detailEmployeId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between rounded-t-3xl">
              <div>
                <h4 className="font-black text-slate-900 text-base">
                  Relevé Individuel — {detailEmployeInfo?.employe_nom || detailEmployeId}
                </h4>
                <p className="text-xs text-slate-500">
                  Période du <strong className="font-mono">{dateFrom}</strong> au{' '}
                  <strong className="font-mono">{dateTo}</strong> ({detailEmployePointages.length} jour(s) pointé(s))
                </p>
              </div>
              <button
                onClick={() => setDetailEmployeId(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              {detailEmployePointages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Aucun pointage saisi pour cet employé sur cette période.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Statut</th>
                        <th className="py-2.5 px-3">Horaires</th>
                        <th className="py-2.5 px-3 text-right">Heures</th>
                        <th className="py-2.5 px-3">Observations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailEmployePointages.map(p => {
                        const badge = STATUT_BADGES[p.statut] || {
                          label: p.statut,
                          cls: 'bg-slate-100 text-slate-700'
                        };
                        return (
                          <tr key={p.id}>
                            <td className="py-2 px-3 font-mono font-bold text-slate-800">{p.date}</td>
                            <td className="py-2 px-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-600">
                              {p.heure_arrivee || '--:--'} → {p.heure_depart || '--:--'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                              {p.heures_travaillees} h
                            </td>
                            <td className="py-2 px-3 text-slate-600">{p.observations || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 rounded-b-3xl flex justify-end">
              <button
                onClick={() => setDetailEmployeId(null)}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
