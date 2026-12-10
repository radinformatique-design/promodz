/**
 * Cloisonnement des données du /api/bootstrap côté SERVEUR.
 * Un utilisateur de type CHANTIER ne reçoit que les données de ses chantiers assignés
 * et aucune donnée "centrale" (compta, juridique, commercial, audit…).
 * Les utilisateurs CENTRAL conservent la vue complète (le filtrage par module reste côté interface).
 */

const CENTRAL_ONLY_KEYS = [
  'comptesBancaires',
  'facturesClients',
  'transactions',
  'declarationsFiscales',
  'cloturesComptables',
  'contratsJuridiques',
  'documentsFonciers',
  'dossiersLitiges',
  'biensImmobiliers',
  'clientsProspects',
  'reservationsVEFA',
  'auditLogs'
];

const CHANTIER_KEYS = ['chantier_id', 'chantier_actuel_id', 'chantier_source_id', 'chantier_cible_id'];

type Row = Record<string, unknown>;

function rowInScope(row: Row, allowed: Set<string>, allowedLots: Set<string>): boolean {
  const present = CHANTIER_KEYS.filter(k => k in row);
  if (present.length > 0) {
    return present.some(k => typeof row[k] === 'string' && allowed.has(row[k] as string));
  }
  if ('lot_id' in row) {
    return typeof row.lot_id === 'string' && allowedLots.has(row.lot_id);
  }
  // Table sans lien chantier détectable (fournisseurs, rôles, paramètres…) : conservée
  return true;
}

export function scopeBootstrapData(
  data: Record<string, unknown>,
  user: { type?: string; chantiers_assignes?: string[] | null }
): Record<string, unknown> {
  if (user.type !== 'CHANTIER') return data;

  const allowed = new Set<string>(user.chantiers_assignes ?? []);
  const out: Record<string, unknown> = { ...data };

  for (const key of CENTRAL_ONLY_KEYS) {
    if (key in out) out[key] = [];
  }

  if (Array.isArray(out.chantiers)) {
    out.chantiers = (out.chantiers as Row[]).filter(c => typeof c.id === 'string' && allowed.has(c.id));
  }

  // Lots autorisés = lots des chantiers assignés (sert à filtrer métrés, postes, etc.)
  const lots = Array.isArray(out.lotsTravaux)
    ? (out.lotsTravaux as Row[]).filter(l => rowInScope(l, allowed, new Set()))
    : [];
  const allowedLots = new Set<string>(lots.map(l => l.id).filter((id): id is string => typeof id === 'string'));
  if (Array.isArray(out.lotsTravaux)) out.lotsTravaux = lots;

  for (const [key, value] of Object.entries(out)) {
    if (key === 'chantiers' || key === 'lotsTravaux' || !Array.isArray(value)) continue;
    if (key === 'utilisateurs' || key === 'roles') continue;
    out[key] = (value as Row[]).filter(
      r => r && typeof r === 'object' && rowInScope(r, allowed, allowedLots)
    );
  }
  return out;
}
