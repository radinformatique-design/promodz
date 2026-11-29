import { Employe, Utilisateur } from '../types/database';

/**
 * Jours fériés nationaux fixes en Algérie (format MM-DD)
 */
export const ALGERIA_FIXED_HOLIDAYS: Record<string, string> = {
  '01-01': "Jour de l'An",
  '01-12': 'Yennayer (Nouvel An Amazigh)',
  '05-01': 'Fête du Travail',
  '07-05': "Fête de l'Indépendance",
  '11-01': 'Fête de la Révolution'
};

export interface DayTypeInfo {
  date: string;
  dayNum: string;
  weekdayShort: string;
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string;
}

const WEEKDAY_FR = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

/**
 * Détermine si une date (YYYY-MM-DD) est un week-end (Vendredi/Samedi en Algérie)
 * ou un jour férié (fixe ou personnalisé).
 */
export function getDayTypeInfo(
  dateStr: string,
  customHolidays: Record<string, string> = {}
): DayTypeInfo {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dow = dt.getDay(); // 0=Dim, 5=Ven, 6=Sam
  const isWeekend = dow === 5 || dow === 6;
  const mmdd = dateStr.slice(5, 10);
  const holidayName = customHolidays[dateStr] || ALGERIA_FIXED_HOLIDAYS[mmdd];
  const isHoliday = Boolean(holidayName);

  return {
    date: dateStr,
    dayNum: String(d || 1).padStart(2, '0'),
    weekdayShort: WEEKDAY_FR[dow] || '',
    isWeekend,
    isHoliday,
    holidayName
  };
}

/**
 * Génère la liste ordonnée de toutes les dates YYYY-MM-DD entre dateFrom et dateTo (inclus, max 62 jours pour la grille).
 */
export function getDatesInRange(dateFrom: string, dateTo: string, maxDays = 62): string[] {
  if (!dateFrom || !dateTo || dateFrom > dateTo) return [];
  const [y1, m1, d1] = dateFrom.split('-').map(Number);
  const [y2, m2, d2] = dateTo.split('-').map(Number);
  const cur = new Date(y1, m1 - 1, d1);
  const end = new Date(y2, m2 - 1, d2);

  const result: string[] = [];
  while (cur <= end && result.length < maxDays) {
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, '0');
    const dd = String(cur.getDate()).padStart(2, '0');
    result.push(`${yyyy}-${mm}-${dd}`);
    cur.setDate(cur.getDate() + 1);
  }
  return result;
}

/**
 * Fusionne la liste des employés RH avec les utilisateurs de chantier (Conducteur de travaux,
 * Magasinier, Métreur vérificateur) afin que TOUT le personnel affecté au chantier apparaisse
 * dans les feuilles de pointage et les synthèses mensuelles.
 */
export function mergeAllPersonnelWithSiteUsers(
  employes: Employe[],
  utilisateurs: Utilisateur[]
): Employe[] {
  const activeEmployes = employes.filter(e => e.statut === 'ACTIF');

  const existingKeys = new Set(
    activeEmployes.map(e => `${e.nom.trim().toLowerCase()}|${e.prenom.trim().toLowerCase()}`)
  );

  const virtualFromUsers: Employe[] = [];

  utilisateurs
    .filter(u => u.statut === 'ACTIF' && u.type === 'CHANTIER')
    .forEach(u => {
      const key = `${u.nom.trim().toLowerCase()}|${u.prenom.trim().toLowerCase()}`;
      if (existingKeys.has(key)) return;
      existingKeys.add(key);

      const posteLower = (u.poste || '').toLowerCase();
      const isMagasinier = posteLower.includes('magasinier');
      const rolePrefix = posteLower.includes('conducteur')
        ? 'CT'
        : posteLower.includes('métreur') || posteLower.includes('metreur')
          ? 'MET'
          : isMagasinier
            ? 'MAG'
            : 'ENC';

      const targetChantier = u.chantiers_assignes?.[0] || 'cht-001';

      virtualFromUsers.push({
        id: `usr-${u.id}`,
        entreprise_id: 'ent-001',
        matricule: `ENC-${rolePrefix}-${u.id.slice(-4).toUpperCase()}`,
        nom: u.nom,
        prenom: u.prenom,
        date_naissance: '1988-01-01',
        lieu_naissance: 'Alger',
        wilaya_naissance: 'Alger',
        nationalite: 'Algérienne',
        nin: '000000000000000000',
        num_cnas: '0000000000',
        telephone: u.telephone || '',
        adresse: '',
        commune: '',
        wilaya: 'Alger',
        personne_urgence_nom: '',
        personne_urgence_tel: '',
        categorie: isMagasinier ? 'CADRE_ADMINISTRATIF' : 'INGENIEUR',
        qualification: u.poste || 'Encadrement Chantier',
        type_contrat: 'CDI',
        date_embauche: '2024-01-01',
        salaire_base_dzd: 0,
        chantier_actuel_id: targetChantier,
        chantier_actuel_nom: targetChantier,
        date_affectation_actuelle: '2024-01-01',
        statut: 'ACTIF',
        documents_fournis: {
          carte_chifa_cnas: true,
          certificat_medical_aptitude: true,
          copie_cni_nin: true,
          attestation_travail_ou_diplome: true,
          photos_identite: true,
          fiche_anthropometrique: true
        },
        created_at: u.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    });

  return [...virtualFromUsers, ...activeEmployes];
}
