'use client';

import React, { createContext, useContext, useState, useMemo, useCallback, ReactNode, useEffect } from 'react';
import {
  Entreprise,
  Chantier,
  Utilisateur,
  Role,
  Permission,
  RolePermission,
  Notification,
  NotificationActionHistory,
  AuditLog,
  DocumentGED,
  UserSession,
  ModuleCode,
  PermissionAction,
  AuditAction,
  CompteBancaire,
  ParametresGeneraux,
  Employe,
  AffectationHistorique,
  PointageLigne,
  DemandeDerogationPointage,
  CongeAbsence,
  Fournisseur,
  DemandeAchat,
  DemandeAchatValidationHistorique,
  ComparaisonOffre,
  BonCommande,
  BonLivraisonReception,
  FactureFournisseur,
  StatutDemandeAchat,
  NiveauUrgence,
  ArticleStock,
  MouvementStock,
  BonSortie,
  TransfertInterChantier,
  InventaireMagasin,
  OutillageMagasin,
  OutillageEtat,
  MouvementOutillageJournalier,
  Vehicule,
  Entretien,
  PieceRemplacable,
  HistoriquePermutationPneu,
  HistoriqueRemplacementPiece,
  LotTravaux,
  StructureChantier,
  PosteTravaux,
  MetreVérification,
  RapportChantier,
  ControleCTC,
  PlanBET,
  SituationTravaux,
  FactureClient,
  TransactionFinanciere,
  DeclarationFiscale,
  ClotureComptableMensuelle,
  EcritureComptable,
  ContratJuridique,
  DocumentFoncierAdmin,
  DossierLitige,
  BienImmobilier,
  StatutBienImmobilier,
  ClientProspect,
  ReservationVenteVEFA,
  ChatMessage,
  ChatConversation,
  ChatGroupInfo,
  TachePlanning
} from '../types/database';
import {
  DEFAULT_ENTREPRISE,
  DEFAULT_PARAMETRES_GENERAUX
} from '../data/systemConstants';
import { authService, VerificationResult } from '../services/authService';
import { showToast } from '../lib/toast';
import { getDefaultNavForUser, isNotificationRelevantForUser } from '../lib/modularPermissions';

interface AppContextType {
  entreprise: Entreprise;
  updateEntreprise: (updates: Partial<Entreprise>) => void;
  chantiers: Chantier[];
  allChantiers: Chantier[]; // Liste complète pour l'administration
  selectedChantierId: string | 'ALL';
  setSelectedChantierId: (id: string | 'ALL') => void;
  currentChantier: Chantier | null;
  addChantier: (data: Partial<Chantier>) => void;
  updateChantier: (id: string, data: Partial<Chantier>) => void;
  deleteChantierControlled: (id: string) => { success: boolean; message: string };
  
  // Comptes Bancaires
  comptesBancaires: CompteBancaire[];
  addCompteBancaire: (data: Omit<CompteBancaire, 'id' | 'created_at' | 'updated_at'>) => void;
  updateCompteBancaire: (id: string, updates: Partial<CompteBancaire>) => void;
  deleteCompteBancaire: (id: string) => void;
  
  // Paramètres Généraux
  parametresGeneraux: ParametresGeneraux;
  updateParametresGeneraux: (updates: Partial<ParametresGeneraux>) => void;
  currentLanguage: 'fr';
  setLanguage: (lang: 'fr') => void;
  isRtl: boolean;
  authChecking: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
  
  // Authentification & Utilisateurs
  currentUser: Utilisateur | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, deviceInfo?: string) => Promise<{ success: boolean; error?: string }>;
  setupInitialAdmin: (data: { nom: string; prenom: string; email: string; telephone: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchUserPersona: (user: Utilisateur) => void;
  resetUserPassword: (email: string, newPassword?: string) => Promise<{ success: boolean; message: string; tempPassword?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  
  utilisateurs: Utilisateur[];
  addUtilisateur: (data: Parameters<typeof authService.createUser>[0]) => Utilisateur;
  updateUtilisateur: (id: string, updates: Partial<Utilisateur>) => Utilisateur;
  deleteUtilisateur: (id: string) => { success: boolean; message: string };
  
  // Sessions
  getUserSessions: (userId: string) => UserSession[];
  revokeSession: (sessionId: string) => boolean;
  
  // RBAC & Permissions
  roles: Role[];
  permissions: Permission[];
  rolePermissions: RolePermission[];
  updateRolePermission: (roleId: string, permissionId: string, grant: boolean) => void;
  saveRbacMatrix: (matrix: RolePermission[]) => void;
  verifyAccess: (module: ModuleCode, action?: PermissionAction, targetChantierId?: string | 'ALL') => VerificationResult;
  hasPermission: (module: ModuleCode, action: PermissionAction) => boolean;
  
  // Sécurité & Audit
  notifications: Notification[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  traiterValidationNotificationDirection: (
    notifId: string,
    decision: 'VALIDER' | 'REFUSER',
    motif?: string
  ) => { success: boolean; message: string };
  auditLogs: AuditLog[];
  logOperation: (
    action: AuditAction,
    module: ModuleCode,
    entite_cible: string,
    entite_id: string,
    description: string,
    chantier_id?: string,
    details?: { avant?: Record<string, unknown>; apres?: Record<string, unknown> }
  ) => void;
  
  // GED
  documents: DocumentGED[];
  addDocument: (doc: Omit<DocumentGED, 'id' | 'created_at' | 'updated_at' | 'uploade_par_id' | 'uploade_par_nom'>) => void;

  // Messagerie & Canaux
  messages: ChatMessage[];
  unreadMessagesCount: number;
  envoyerMessage: (msg: Omit<ChatMessage, 'id' | 'created_at' | 'lu'>) => Promise<ChatMessage>;
  marquerMessageLu: (id: string) => void;
  marquerConversationLue: (conversationId: string) => void;
  creerGroupeDiscussion: (nom: string, description: string, participantsIds: string[]) => Promise<{ success: boolean; group?: ChatGroupInfo; error?: string }>;
  
  // Ressources Humaines & Pointage
  employes: Employe[];
  addEmploye: (data: Omit<Employe, 'id' | 'created_at' | 'updated_at'>) => Employe;
  updateEmploye: (id: string, updates: Partial<Employe>) => void;
  transfererEmploye: (employeId: string, chantierCibleId: string, motif: string, dateEffet: string) => void;
  affectationsHistorique: AffectationHistorique[];
  congesAbsences: CongeAbsence[];
  addCongeAbsence: (data: Omit<CongeAbsence, 'id' | 'created_at'>) => void;
  updateCongeStatut: (id: string, statut: 'VALIDE' | 'REFUSE') => void;
  pointages: PointageLigne[];
  enregistrerPointage: (chantierId: string, date: string, lignes: PointageLigne[]) => { success: boolean; message: string; locked?: boolean };
  demandesDerogation: DemandeDerogationPointage[];
  soumettreDemandeDerogationPointage: (demande: Omit<DemandeDerogationPointage, 'id' | 'statut_demande_approbation' | 'created_at'>) => void;
  traiterDemandeDerogation: (demandeId: string, decision: 'VALIDER' | 'REFUSER', motifRefus?: string) => void;
  simulatedPointageTime: string;
  setSimulatedPointageTime: (time: string) => void;

  // Achats et Approvisionnements (Circuit Direct Chantiers)
  fournisseurs: Fournisseur[];
  demandesAchat: DemandeAchat[];
  comparaisonsOffres: ComparaisonOffre[];
  bonsCommande: BonCommande[];
  receptionsChantier: BonLivraisonReception[];
  facturesFournisseurs: FactureFournisseur[];
  
  creerDemandeAchat: (data: {
    chantier_id: string;
    designation_produit: string;
    famille_article: string;
    quantite_demandee: number;
    unite_mesure: string;
    niveau_urgence: NiveauUrgence;
    justification: string;
    date_besoin_chantier: string;
    estimation_budget_dzd?: number;
  }) => { success: boolean; message: string; da?: DemandeAchat };

  validerDemandeAchatComptabilite: (
    daId: string,
    decision: 'VALIDER' | 'REFUSER',
    motif?: string
  ) => { success: boolean; message: string };

  enregistrerOffresFournisseurs: (
    daId: string,
    offres: Omit<ComparaisonOffre, 'id' | 'demande_achat_id'>[]
  ) => { success: boolean; message: string };

  choisirOffreRetenue: (daId: string, offreId: string) => void;

  emettreBonCommande: (data: {
    demande_achat_id: string;
    fournisseur_id: string;
    quantite_commandee: number;
    prix_unitaire_ht_dzd: number;
    taux_tva_pct?: number;
    date_livraison_prevue: string;
    delai_paiement?: string;
  }) => { success: boolean; message: string; bc?: BonCommande };

  enregistrerReceptionChantier: (data: {
    bon_commande_id: string;
    numero_bl_fournisseur: string;
    quantite_recue: number;
    quantite_conforme: number;
    quantite_rejetee: number;
    conformite_qualite: 'CONFORME' | 'NON_CONFORME' | 'RESERVES';
    motif_rejet_ou_reserves?: string;
    numero_plaque_camion?: string;
    nom_chauffeur?: string;
  }) => { success: boolean; message: string; br?: BonLivraisonReception };

  enregistrerFactureFournisseur: (data: {
    bon_commande_id: string;
    bon_reception_ref: string;
    numero_facture: string;
    date_facture: string;
    date_echeance: string;
    montant_ht_dzd: number;
    mode_paiement: 'VIREMENT_BANCAIRE' | 'CHEQUE_BANCAIRE' | 'TRAITE';
  }) => { success: boolean; message: string; facture?: FactureFournisseur };

  validerFactureCompta: (factureId: string, statut: 'BON_A_PAYER' | 'LITIGE' | 'PAYEE') => void;

  addFournisseur: (data: Omit<Fournisseur, 'id' | 'created_at'>) => Fournisseur;
  updateFournisseur: (id: string, updates: Partial<Fournisseur>) => void;

  // Magasin & Gestion des Stocks (100% indépendant par chantier)
  articlesStock: ArticleStock[];
  mouvementsStock: MouvementStock[];
  bonsSortie: BonSortie[];
  transfertsInterChantier: TransfertInterChantier[];
  inventairesMagasin: InventaireMagasin[];
  
  creerBonSortie: (data: {
    chantier_id: string;
    article_id: string;
    quantite: number;
    destination: string;
    beneficiaire: string;
    motif: string;
  }) => { success: boolean; message: string; bs?: BonSortie };

  validerBonSortieConducteur: (
    bsId: string,
    decision: 'VALIDE' | 'REFUSE',
    motifRefus?: string
  ) => { success: boolean; message: string };

  confirmerBonSortieMagasinier: (bsId: string) => { success: boolean; message: string };

  creerTransfertInterChantier: (data: {
    chantier_source_id: string;
    chantier_cible_id: string;
    article_id: string;
    quantite: number;
    motif: string;
  }) => { success: boolean; message: string };

  enregistrerInventaire: (data: {
    chantier_id: string;
    lignes: { article_id: string; stock_physique: number; observation?: string }[];
  }) => { success: boolean; message: string };

  ajouterArticleStock: (data: Omit<ArticleStock, 'id' | 'updated_at'>) => ArticleStock;

  // Outillages Magasin (gérés par Magasinier, consultables par les comptes autorisés)
  outillagesMagasin: OutillageMagasin[];
  mouvementsOutillage: MouvementOutillageJournalier[];
  ajouterOutillage: (data: Omit<OutillageMagasin, 'id' | 'quantite_disponible' | 'prets_actifs' | 'updated_at'>) => { success: boolean; message: string; outil?: OutillageMagasin };
  preterOutillage: (outillageId: string, beneficiaireNom: string, quantite: number, dateRetourPrevue?: string, observations?: string) => { success: boolean; message: string };
  retournerOutillage: (outillageId: string, pretId: string, etatRetour: OutillageEtat) => { success: boolean; message: string };
  supprimerOutillage: (outillageId: string) => { success: boolean; message: string };

  // Matériel & Parc Automobile
  vehicules: Vehicule[];
  entretiens: Entretien[];
  piecesRemplacables: PieceRemplacable[];
  
  ajouterVehicule: (data: Omit<Vehicule, 'id' | 'created_at'>) => Vehicule;
  modifierVehicule: (id: string, updates: Partial<Vehicule>) => Vehicule | null;
  supprimerVehicule: (id: string) => boolean;
  affecterVehiculeChantier: (vehiculeId: string, chantierId: string, chantierNom: string, conducteurNom: string, motif?: string, bonTransfertRef?: string) => Vehicule | null;
  mettreAJourCompteur: (vehiculeId: string, nouveauKm?: number, nouvellesHeures?: number) => Vehicule | null;
  enregistrerEntretien: (data: Omit<Entretien, 'id' | 'created_at'>) => Entretien;
  declarerPanne: (vehiculeId: string, description: string, gravite?: 'FAIBLE' | 'MOYENNE' | 'CRITIQUE' | 'IMMOBILISATION', garageNom?: string, coutEstime?: number) => Entretien;
  renouvelerAssurance: (vehiculeId: string, nouvelleCompagnie: string, nouvellePolice: string, dateDebut: string, dateFin: string, coutDzd: number, quittanceRef?: string) => Vehicule | null;
  gererPieceRemplacable: (data: Omit<PieceRemplacable, 'id' | 'created_at'>) => PieceRemplacable;
  modifierEtatPieceRemplacable: (pieceId: string, etat: PieceRemplacable['etat']) => void;
  supprimerPieceRemplacable: (pieceId: string) => void;
  permuterPneus: (vehiculeId: string, pieceId1: string, pieceId2: string, km: number, motif: string, operateur: string) => boolean;
  remplacerPieceRemplacable: (pieceId: string, nouvellePiece: Omit<PieceRemplacable, 'id' | 'created_at'>, motif: string, note?: string) => PieceRemplacable | null;

  // Comptabilité & Fiscalité
  facturesClients: FactureClient[];
  transactions: TransactionFinanciere[];
  declarationsFiscales: DeclarationFiscale[];
  cloturesComptables: ClotureComptableMensuelle[];
  
  isPeriodeCloturee: (dateStr: string) => boolean;
  executerClotureMensuelle: (annee: number, mois: number, observations?: string) => { success: boolean; message: string; cloture?: ClotureComptableMensuelle };
  deverrouillerPeriodeComptable: (periodeCle: string) => { success: boolean; message: string };
  
  creerFactureClient: (data: Omit<FactureClient, 'id' | 'created_at' | 'statut_paiement'>) => FactureClient;
  enregistrerTransaction: (data: Omit<TransactionFinanciere, 'id' | 'created_at'>) => TransactionFinanciere;
  payerFactureFournisseur: (factureId: string, compteBancaireId: string, reference: string) => void;
  payerFactureClient: (factureId: string, compteBancaireId: string, reference: string) => void;
  soumettreDeclarationFiscale: (data: Omit<DeclarationFiscale, 'id' | 'created_at' | 'statut'>) => DeclarationFiscale;

  // Module Juridique & Contentieux
  contratsJuridiques: ContratJuridique[];
  documentsFonciers: DocumentFoncierAdmin[];
  dossiersLitiges: DossierLitige[];
  ajouterContratJuridique: (data: Omit<ContratJuridique, 'id' | 'created_at' | 'historique_modifications' | 'pieces_jointes'>) => ContratJuridique;
  ajouterDocumentFoncier: (data: Omit<DocumentFoncierAdmin, 'id' | 'created_at' | 'pieces_jointes'>) => DocumentFoncierAdmin;
  ajouterDossierLitige: (data: Omit<DossierLitige, 'id' | 'created_at' | 'historique_audiences' | 'pieces_jointes'>) => DossierLitige;
  ajouterPieceJointeJuridique: (type: 'CONTRAT' | 'FONCIER' | 'LITIGE', targetId: string, titre: string, nom_fichier: string, taille_ko: number) => void;

  // Module Commercial & Promotion Immobilière
  biensImmobiliers: BienImmobilier[];
  clientsProspects: ClientProspect[];
  reservationsVEFA: ReservationVenteVEFA[];
  ajouterBienImmobilier: (data: Omit<BienImmobilier, 'id' | 'created_at' | 'updated_at' | 'historique_commercial'>) => BienImmobilier;
  changerStatutBienImmobilier: (bienId: string, statut: StatutBienImmobilier, clientNom?: string, clientTel?: string, remarques?: string) => void;
  ajouterClientProspect: (data: Omit<ClientProspect, 'id' | 'created_at' | 'numero_fiche' | 'nb_visites'>) => ClientProspect;
  creerReservationVEFA: (data: { bienId: string; clientId: string; notaireNom: string; prixConvenu: number }) => ReservationVenteVEFA;

  // Service Technique
  lotsTravaux: LotTravaux[];
  structuresChantier: StructureChantier[];
  postesTravaux: PosteTravaux[];
  metres: MetreVérification[];
  rapportsChantier: RapportChantier[];
  controlesCTC: ControleCTC[];
  plansBET: PlanBET[];
  situationsTravaux: SituationTravaux[];
  
  ajouterLotTravaux: (lot: Omit<LotTravaux, 'id'>) => LotTravaux;
  ajouterPosteTravaux: (poste: Omit<PosteTravaux, 'id'>) => PosteTravaux;
  ajouterMetre: (data: Omit<MetreVérification, 'id' | 'statut'>) => MetreVérification;
  validerMetre: (metreId: string, decision: 'VALIDE' | 'REJETE') => void;
  soumettreRapportChantier: (data: Omit<RapportChantier, 'id' | 'statut'>) => RapportChantier;
  ajouterControleCTC: (ctc: Omit<ControleCTC, 'id'>) => ControleCTC;
  ajouterPlanBET: (plan: Omit<PlanBET, 'id'>) => PlanBET;
  ajouterSituationTravaux: (sit: Omit<SituationTravaux, 'id'>) => SituationTravaux;
  validerSituationTravaux: (id: string, statut: SituationTravaux['statut']) => void;

  // Chef de Projet & Planification des Travaux
  affecterEmployeBatiment: (employeId: string, batimentId: string, batimentNom: string) => { success: boolean; message: string };
  ajouterStructureBatiment: (chantierId: string, libelle: string, type?: 'BATIMENT' | 'BLOC' | 'ETAGE' | 'OUVRAGE') => StructureChantier;
  viserDemandeAchatChefProjet: (daId: string, decision: 'VALIDER' | 'REFUSER', commentaire?: string) => { success: boolean; message: string };
  tachesPlanning: TachePlanning[];
  ajouterTachePlanning: (data: Omit<TachePlanning, 'id' | 'created_at' | 'updated_at'>) => TachePlanning;
  modifierTachePlanning: (id: string, updates: Partial<TachePlanning>) => void;
  supprimerTachePlanning: (id: string) => void;

  // Navigation & Access Guard
  activeNav: string;
  setActiveNav: (nav: string) => void;
  securityViolation: { module: string; message: string; ruleCode: string } | null;
  clearSecurityViolation: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [entreprise, setEntreprise] = useState<Entreprise>(DEFAULT_ENTREPRISE);
  const [comptesBancaires, setComptesBancaires] = useState<CompteBancaire[]>([]);
  const [parametresGeneraux, setParametresGeneraux] = useState<ParametresGeneraux>(DEFAULT_PARAMETRES_GENERAUX);
  const [currentLanguage, setCurrentLanguageState] = useState<'fr'>('fr');
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [allChantiers, setAllChantiers] = useState<Chantier[]>([]);
  const [currentUser, setCurrentUser] = useState<Utilisateur | null>(authService.getAuthenticatedUser());
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>(authService.getAllUsers());
  const [roles, setRoles] = useState<Role[]>(authService.getAllRoles());
  const [permissions, setPermissions] = useState<Permission[]>(authService.getAllPermissions());
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>(authService.getRolePermissions());

  const isUserAdmin = (user?: Utilisateur | null) => {
    if (!user) return false;
    return (
      user.role_id === 'role-admin' ||
      user.role_id === 'e1765d0a-e4f1-6f94-9f3c-d757a576d60e' ||
      roles.find(r => r.id === user.role_id || r.code === user.role_id)?.code === 'ADMINISTRATEUR'
    );
  };
  
  const [selectedChantierId, setSelectedChantierId] = useState<string | 'ALL'>('ALL');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [documents, setDocuments] = useState<DocumentGED[]>([]);
  const [activeNav, setActiveNavState] = useState<string>('dashboard');
  const [securityViolation, setSecurityViolation] = useState<{ module: string; message: string; ruleCode: string } | null>(null);

  // RH & Pointage State
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [affectationsHistorique, setAffectationsHistorique] = useState<AffectationHistorique[]>([]);
  const [congesAbsences, setCongesAbsences] = useState<CongeAbsence[]>([]);
  const [pointages, setPointages] = useState<PointageLigne[]>([]);
  const [demandesDerogation, setDemandesDerogation] = useState<DemandeDerogationPointage[]>([]);
  const [simulatedPointageTime, setSimulatedPointageTime] = useState<string>('08:00');

  // Approvisionnements State (Circuit Direct Chantiers)
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
  const [demandesAchat, setDemandesAchat] = useState<DemandeAchat[]>([]);
  const [comparaisonsOffres, setComparaisonsOffres] = useState<ComparaisonOffre[]>([]);
  const [bonsCommande, setBonsCommande] = useState<BonCommande[]>([]);
  const [receptionsChantier, setReceptionsChantier] = useState<BonLivraisonReception[]>([]);
  const [facturesFournisseurs, setFacturesFournisseurs] = useState<FactureFournisseur[]>([]);

  // Magasin & Stock State (100% indépendant par chantier)
  const [articlesStock, setArticlesStock] = useState<ArticleStock[]>([]);
  const [mouvementsStock, setMouvementsStock] = useState<MouvementStock[]>([]);
  const [bonsSortie, setBonsSortie] = useState<BonSortie[]>([]);
  const [transfertsInterChantier, setTransfertsInterChantier] = useState<TransfertInterChantier[]>([]);
  const [inventairesMagasin, setInventairesMagasin] = useState<InventaireMagasin[]>([]);
  const [outillagesMagasin, setOutillagesMagasin] = useState<OutillageMagasin[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('batiprom_outillages_magasin');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('batiprom_outillages_magasin', JSON.stringify(outillagesMagasin));
      } catch {}
    }
  }, [outillagesMagasin]);

  const [mouvementsOutillage, setMouvementsOutillage] = useState<MouvementOutillageJournalier[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('batiprom_mouvements_outillage');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('batiprom_mouvements_outillage', JSON.stringify(mouvementsOutillage));
      } catch {}
    }
  }, [mouvementsOutillage]);

  // Matériel & Parc Automobile
  const [vehicules, setVehicules] = useState<Vehicule[]>([]);
  const [entretiens, setEntretiens] = useState<Entretien[]>([]);
  const [piecesRemplacables, setPiecesRemplacables] = useState<PieceRemplacable[]>([]);

  // Comptabilité & Fiscalité State
  const [facturesClients, setFacturesClients] = useState<FactureClient[]>([]);
  const [transactions, setTransactions] = useState<TransactionFinanciere[]>([]);
  const [declarationsFiscales, setDeclarationsFiscales] = useState<DeclarationFiscale[]>([]);
  const [cloturesComptables, setCloturesComptables] = useState<ClotureComptableMensuelle[]>([]);

  // Module Juridique State
  const [contratsJuridiques, setContratsJuridiques] = useState<ContratJuridique[]>([]);
  const [documentsFonciers, setDocumentsFonciers] = useState<DocumentFoncierAdmin[]>([]);
  const [dossiersLitiges, setDossiersLitiges] = useState<DossierLitige[]>([]);

  // Module Commercial State
  const [biensImmobiliers, setBiensImmobiliers] = useState<BienImmobilier[]>([]);
  const [clientsProspects, setClientsProspects] = useState<ClientProspect[]>([]);
  const [reservationsVEFA, setReservationsVEFA] = useState<ReservationVenteVEFA[]>([]);

  // Service Technique State
  const [lotsTravaux, setLotsTravaux] = useState<LotTravaux[]>([]);
  const [structuresChantier, setStructuresChantier] = useState<StructureChantier[]>([]);
  const [postesTravaux, setPostesTravaux] = useState<PosteTravaux[]>([]);
  const [metres, setMetres] = useState<MetreVérification[]>([]);
  const [rapportsChantier, setRapportsChantier] = useState<RapportChantier[]>([]);
  const [controlesCTC, setControlesCTC] = useState<ControleCTC[]>([]);
  const [plansBET, setPlansBET] = useState<PlanBET[]>([]);
  const [situationsTravaux, setSituationsTravaux] = useState<SituationTravaux[]>([]);
  const [tachesPlanning, setTachesPlanning] = useState<TachePlanning[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('batiprom_taches_planning');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('batiprom_taches_planning', JSON.stringify(tachesPlanning));
      } catch {}
    }
  }, [tachesPlanning]);

  // ==========================================
  // CHARGEMENT DONNÉES DEPUIS LA BASE DE DONNÉES (Supabase)
  // ==========================================
  const [dbSource, setDbSource] = useState<'demo' | 'database' | 'loading'>('loading');

  // Restauration de session (cookie HTTP-only) au chargement : rechargement de page, autre onglet…
  const [authChecking, setAuthChecking] = useState(true);
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async r => (r.ok ? r.json() : null))
      .then(json => {
        if (!active || !json?.user) return;
        const restored = authService.restoreSession(json.user as Utilisateur);
        setCurrentUser(restored);
        setUtilisateurs(authService.getAllUsers());
        if (restored.type === 'CHANTIER') {
          setSelectedChantierId(restored.chantiers_assignes[0] || 'ALL');
        }
        setActiveNavState(getDefaultNavForUser(restored));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authUserId = currentUser?.id ?? null;

  useEffect(() => {
    // Les données métier ne sont chargées qu'une fois connecté (l'API exige une session)
    if (!authUserId) return;

    // Matrice RBAC enregistrée en base : identique quel que soit le navigateur
    fetch('/api/administration/matrice', { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (Array.isArray(json?.matrix) && json.matrix.length > 0) {
          authService.setRolePermissionsFromServer(json.matrix);
          setRolePermissions(authService.getRolePermissions());
        }
      })
      .catch(() => {});

    const loadFromDatabase = async () => {
      try {
        const response = await fetch('/api/bootstrap', { credentials: 'include' });
        if (!response.ok) {
          console.warn('[AppContext] Bootstrap API non disponible, données démo conservées');
          setDbSource('demo');
          return;
        }
        const result = await response.json();
        const { source, data } = result;

        if (source === 'database' && data) {
          // Hydratation des utilisateurs & rôles depuis Supabase
          if (data.utilisateurs?.length) {
            authService.setUsers(data.utilisateurs);
            setUtilisateurs(authService.getAllUsers());
            const authUser = authService.getAuthenticatedUser();
            if (authUser) setCurrentUser(authUser);
          }
          if (data.roles?.length) {
            authService.setRoles(data.roles);
            setRoles(authService.getAllRoles());
          }

          // Hydratation depuis la vraie base de données
          // On utilise toujours les données DB, même si tableau vide ([] = pas de demo)
          if (data.entreprise) setEntreprise(data.entreprise);
          setAllChantiers(data.chantiers ?? []);
          setComptesBancaires(data.comptesBancaires ?? []);
          if (data.parametresGeneraux) {
            setParametresGeneraux({
              ...DEFAULT_PARAMETRES_GENERAUX,
              ...data.parametresGeneraux,
              horaires_travail: data.parametresGeneraux.horaires_travail || DEFAULT_PARAMETRES_GENERAUX.horaires_travail,
              notifications_config: data.parametresGeneraux.notifications_config || DEFAULT_PARAMETRES_GENERAUX.notifications_config,
              unites_mesure: data.parametresGeneraux.unites_mesure || DEFAULT_PARAMETRES_GENERAUX.unites_mesure,
              exercices_comptables: data.parametresGeneraux.exercices_comptables || DEFAULT_PARAMETRES_GENERAUX.exercices_comptables,
            });
          }
          let loadedEmployes: Employe[] = data.employes ?? [];
          if (typeof window !== 'undefined') {
            try {
              const rawBat = localStorage.getItem('batiprom_employes_batiments');
              if (rawBat) {
                const batMap = JSON.parse(rawBat);
                loadedEmployes = loadedEmployes.map(e =>
                  batMap[e.id] ? { ...e, ...batMap[e.id] } : e
                );
              }
            } catch {}
          }
          setEmployes(loadedEmployes);
          setAffectationsHistorique(data.affectationsHistorique ?? []);
          setCongesAbsences(data.congesAbsences ?? []);
          setPointages(data.pointages ?? []);
          setDemandesDerogation(data.demandesDerogation ?? []);
          setFournisseurs(data.fournisseurs ?? []);
          setDemandesAchat(data.demandesAchat ?? []);
          setComparaisonsOffres(data.comparaisonsOffres ?? []);
          setBonsCommande(data.bonsCommande ?? []);
          setReceptionsChantier(data.receptionsChantier ?? []);
          setFacturesFournisseurs(data.facturesFournisseurs ?? []);
          setArticlesStock(data.articlesStock ?? []);
          setMouvementsStock(data.mouvementsStock ?? []);
          setBonsSortie(data.bonsSortie ?? []);
          setTransfertsInterChantier(data.transfertsInterChantier ?? []);
          setInventairesMagasin(data.inventairesMagasin ?? []);
          setVehicules(data.vehicules ?? []);
          setEntretiens(data.entretiens ?? []);
          setPiecesRemplacables(data.piecesRemplacables ?? []);
          setNotifications(data.notifications ?? []);
          setAuditLogs(data.auditLogs ?? []);
          setDocuments(data.documents ?? []);
          setLotsTravaux(
            (data.lotsTravaux ?? []).map((l: any) => ({
              ...l,
              code_lot: l.code_lot || l.code || 'LOT',
              libelle: l.libelle || l.designation || 'Lot sans libellé',
              budget_prevu: Number(l.budget_prevu ?? l.montant_marche ?? 0) || 0,
              ordre: Number(l.ordre ?? 0) || 0
            }))
          );
          setStructuresChantier(data.structuresChantier ?? []);
          setPostesTravaux(data.postesTravaux ?? []);
          setMetres(data.metres ?? []);
          setRapportsChantier(data.rapportsChantier ?? []);
          setControlesCTC(data.controlesCTC ?? []);
          setPlansBET(data.plansBET ?? []);
          setSituationsTravaux(data.situationsTravaux ?? []);
          if (Array.isArray(data.tachesPlanning) && data.tachesPlanning.length > 0) {
            setTachesPlanning(data.tachesPlanning);
          }
          setFacturesClients(data.facturesClients ?? []);
          setTransactions(data.transactions ?? []);
          setDeclarationsFiscales(data.declarationsFiscales ?? []);
          setCloturesComptables(data.cloturesComptables ?? []);
          setContratsJuridiques(data.contratsJuridiques ?? []);
          setDocumentsFonciers(data.documentsFonciers ?? []);
          setDossiersLitiges(data.dossiersLitiges ?? []);
          setBiensImmobiliers(data.biensImmobiliers ?? []);
          setClientsProspects(data.clientsProspects ?? []);
          setReservationsVEFA(data.reservationsVEFA ?? []);

          setDbSource('database');
          console.info('[AppContext] ✅ Données chargées depuis Supabase');
        } else {
          setDbSource('database');
        }
      } catch (err) {
        console.warn('[AppContext] Erreur chargement DB:', err);
        setDbSource('database');
      }
    };

    loadFromDatabase();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUserId]); // À chaque connexion / restauration de session

  // RTL & Langue (Français standard exclusif)
  const isRtl = false;

  useEffect(() => {
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = 'fr';
  }, []);

  const setLanguage = (lang: 'fr') => {
    setCurrentLanguageState('fr');
    setParametresGeneraux(prev => ({
      ...prev,
      langue_defaut: 'fr',
      is_rtl: false,
      updated_at: new Date().toISOString()
    }));
  };

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      localStorage.setItem('batiprom_theme', newTheme);
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('batiprom_theme') as 'light' | 'dark' | null;
      if (savedTheme === 'dark') {
        setThemeState('dark');
        document.documentElement.classList.add('dark');
      } else {
        setThemeState('light');
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const toggleMobileMenu = () => setIsMobileMenuOpen(prev => !prev);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  // RÈGLE 4 : Filtrage des chantiers autorisés selon le type d'utilisateur
  const authorizedChantiers = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.type === 'CENTRAL') {
      return allChantiers;
    }
    // Pour un utilisateur de chantier : uniquement les chantiers autorisés
    return allChantiers.filter(c => currentUser.chantiers_assignes.includes(c.id));
  }, [allChantiers, currentUser]);

  // Si un utilisateur de chantier est connecté, s'assurer que le chantier sélectionné lui appartient
  useEffect(() => {
    if (currentUser?.type === 'CHANTIER') {
      if (selectedChantierId === 'ALL' || !currentUser.chantiers_assignes.includes(selectedChantierId)) {
        if (currentUser.chantiers_assignes.length > 0) {
          setSelectedChantierId(currentUser.chantiers_assignes[0]);
        }
      }
    }
  }, [currentUser, selectedChantierId]);

  const currentChantier = useMemo(() => {
    if (selectedChantierId === 'ALL') return null;
    return allChantiers.find(c => c.id === selectedChantierId) || null;
  }, [selectedChantierId, allChantiers]);

  // Log audit helper
  const logOperation = (
    action: AuditAction,
    module: ModuleCode,
    entite_cible: string,
    entite_id: string,
    description: string,
    chantier_id?: string,
    details?: { avant?: Record<string, unknown>; apres?: Record<string, unknown> }
  ) => {
    const author = currentUser || {
      id: 'system',
      nom: 'Système',
      prenom: 'Automate',
      email: 'system@batiprom-dz.com'
    };

    const targetChantierId = chantier_id || (selectedChantierId !== 'ALL' ? selectedChantierId : undefined);
    const targetChantier = allChantiers.find(c => c.id === targetChantierId);

    const newLog: AuditLog = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      created_at: new Date().toISOString(),
      utilisateur_id: author.id,
      utilisateur_nom: `${author.prenom} ${author.nom}`,
      utilisateur_email: author.email,
      chantier_id: targetChantierId,
      chantier_nom: targetChantier?.nom_projet,
      module,
      action,
      entite_cible,
      entite_id,
      description,
      adresse_ip: '197.200.12.94',
      user_agent: navigator.userAgent,
      details_modifications: details
    };

    setAuditLogs(prev => [newLog, ...prev]);
  };

  // ==========================================
  // SÉCURITÉ & VÉRIFICATION RBAC
  // ==========================================

  const verifyAccess = (
    module: ModuleCode,
    action: PermissionAction = 'CONSULTER',
    targetChantierId?: string | 'ALL'
  ): VerificationResult => {
    const scopeId = targetChantierId || selectedChantierId;
    return authService.verifyAccess(currentUser, module, action, scopeId);
  };

  const hasPermission = (module: ModuleCode, action: PermissionAction): boolean => {
    const res = verifyAccess(module, action);
    return res.allowed;
  };

  // Intercepteur de navigation sécurisé (Règles 1, 2, 8, 9)
  const setActiveNav = (nav: string) => {
    setIsMobileMenuOpen(false);
    // Si la page cible est le schéma ou le dashboard, toujours autoriser
    if (nav === 'schema') {
      setSecurityViolation(null);
      setActiveNavState(nav);
      return;
    }

    const moduleMapping: Record<string, ModuleCode> = {
      dashboard: 'DASHBOARD',
      chantiers: 'CHANTIERS',
      'suivi-travaux': 'CHANTIERS',
      metres: 'TECHNIQUE',
      pointage: 'POINTAGE',
      administration: 'ADMINISTRATION',
      rh: 'RH',
      juridique: 'JURIDIQUE',
      comptabilite: 'COMPTABILITE',
      technique: 'TECHNIQUE',
      materiel: 'MATERIEL',
      commercial: 'COMMERCIAL',
      approvisionnements: 'APPROVISIONNEMENTS',
      magasin: 'MAGASIN',
      notifications: 'NOTIFICATIONS',
      documents: 'DOCUMENTS',
      parametres: 'PARAMETRES',
      messagerie: 'MESSAGERIE'
    };

    const targetModule = moduleMapping[nav] || 'DASHBOARD';
    const check = verifyAccess(targetModule, 'CONSULTER', selectedChantierId);

    if (!check.allowed) {
      logOperation(
        'ACCES_REFUSE',
        targetModule,
        'navigation_routes',
        nav,
        `Tentative d'accès non autorisé au module "${targetModule}". Règle violée : ${check.ruleViolated || 'NON_AUTORISE'}`
      );

      setSecurityViolation({
        module: targetModule,
        message: check.reason || 'Accès non autorisé selon la matrice des permissions.',
        ruleCode: check.ruleViolated || 'ACCES_INTERDIT'
      });
      return;
    }

    setSecurityViolation(null);
    setActiveNavState(nav);
  };

  const clearSecurityViolation = () => {
    setSecurityViolation(null);
  };

  // ==========================================
  // AUTHENTIFICATION & COMPTES
  // ==========================================

  const login = async (email: string, password: string, deviceInfo?: string) => {
    const res = await authService.login(email, password, deviceInfo);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      if (res.user.type === 'CHANTIER') {
        setSelectedChantierId(res.user.chantiers_assignes[0] || 'ALL');
      } else {
        setSelectedChantierId('ALL');
      }
      // Architecture modulaire stricte : oriente immédiatement vers le module dédié du service
      setActiveNavState(getDefaultNavForUser(res.user));
      logOperation(
        'CREATION',
        'ADMINISTRATION',
        'user_sessions',
        res.user.id,
        `Connexion réussie de ${res.user.prenom} ${res.user.nom} (${res.user.poste})`
      );
    }
    return { success: res.success, error: res.error };
  };

  const setupInitialAdmin = async (data: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    password: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/auth/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await resp.json();
      if (!resp.ok || !json.user) {
        return { success: false, error: json.error || 'Impossible de créer le compte administrateur.' };
      }

      authService.registerExternalUser(json.user);
      setUtilisateurs(authService.getAllUsers());

      return await login(data.email, data.password, 'Configuration Initiale Administrateur');
    } catch {
      return { success: false, error: 'Erreur réseau lors de la création du compte administrateur.' };
    }
  };

  const logout = () => {
    if (currentUser) {
      logOperation(
        'SUPPRESSION',
        'ADMINISTRATION',
        'user_sessions',
        currentUser.id,
        `Déconnexion de ${currentUser.prenom} ${currentUser.nom}`
      );
    }
    authService.logout();
    setCurrentUser(null);
    setSelectedChantierId('ALL');
  };

  const switchUserPersona = (user: Utilisateur) => {
    authService.setAuthenticatedUser(user);
    setCurrentUser(user);
    setSecurityViolation(null);

    // Ajuste le chantier sélectionné
    if (user.type === 'CHANTIER') {
      setSelectedChantierId(user.chantiers_assignes[0] || 'ALL');
    } else {
      setSelectedChantierId('ALL');
    }
    // Architecture modulaire stricte : oriente immédiatement vers le module dédié du service
    setActiveNavState(getDefaultNavForUser(user));

    logOperation(
      'MODIFICATION',
      'ADMINISTRATION',
      'utilisateurs',
      user.id,
      `Bascule d'environnement simulée sur l'utilisateur : ${user.prenom} ${user.nom} (${user.poste})`
    );
  };

  const resetUserPassword = async (
    email: string,
    _newPassword?: string
  ): Promise<{ success: boolean; message: string; tempPassword?: string }> => {
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email })
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return { success: false, message: json.error || 'Réinitialisation impossible.' };
      }
      logOperation(
        'MODIFICATION',
        'ADMINISTRATION',
        'utilisateurs_passwords',
        email,
        `Réinitialisation du mot de passe pour le compte ${email}`
      );
      return { success: true, message: json.message, tempPassword: json.tempPassword };
    } catch {
      return { success: false, message: 'Erreur réseau lors de la réinitialisation.' };
    }
  };

  const changePassword = async (
    currentPasswordAttempt: string,
    newPasswordAttempt: string
  ): Promise<{ success: boolean; error?: string; message?: string }> => {
    if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
    let res: { success: boolean; error?: string; message?: string };
    try {
      const resp = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword: currentPasswordAttempt, newPassword: newPasswordAttempt })
      });
      const json = await resp.json().catch(() => ({}));
      res = resp.ok
        ? { success: true, message: json.message }
        : { success: false, error: json.error || 'Changement de mot de passe impossible.' };
    } catch {
      res = { success: false, error: 'Erreur réseau.' };
    }
    if (res.success) {
      setCurrentUser(prev => (prev ? { ...prev, must_change_password: false } : prev));
      logOperation(
        'MODIFICATION',
        'ADMINISTRATION',
        'utilisateurs_passwords',
        currentUser.id,
        `Changement de mot de passe réussi pour ${currentUser.prenom} ${currentUser.nom}`
      );
    }
    return res;
  };

  const addUtilisateur = (data: Parameters<typeof authService.createUser>[0]) => {
    const newUser = authService.createUser(data);
    setUtilisateurs(authService.getAllUsers());

    // Synchronisation en temps réel avec la table Supabase
    fetch('/api/administration/utilisateurs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...newUser, password: data.initialPassword || undefined })
    })
    .then(res => res.json())
    .then(dbUser => {
      if (dbUser?.id) {
        authService.updateUser(newUser.id, { id: dbUser.id });
        setUtilisateurs(authService.getAllUsers());
      }
      if (dbUser?.tempPassword) {
        showToast(`Compte créé. Mot de passe temporaire : ${dbUser.tempPassword} (à communiquer à l’utilisateur).`, 'success');
      } else if (dbUser?.error) {
        showToast(`Erreur serveur : ${dbUser.error}`, 'error');
      }
    })
    .catch(err => console.warn('[Supabase Sync Create User Error]:', err));

    logOperation(
      'CREATION',
      'ADMINISTRATION',
      'utilisateurs',
      newUser.id,
      `Création du compte utilisateur : ${newUser.prenom} ${newUser.nom} (${newUser.type} - ${newUser.poste})`
    );
    return newUser;
  };

  const updateUtilisateur = (id: string, updates: Partial<Utilisateur>) => {
    const existing = utilisateurs.find(u => u.id === id);
    const updated = authService.updateUser(id, updates);
    setUtilisateurs(authService.getAllUsers());
    if (
      currentUser?.id === id ||
      (existing && currentUser?.email?.toLowerCase() === existing.email.toLowerCase())
    ) {
      setCurrentUser(updated);
    }
    // Synchronisation en temps réel avec la table Supabase
    fetch('/api/administration/utilisateurs', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates, email: updated.email })
    }).catch(err => console.warn('[Supabase Sync User Error]:', err));

    logOperation(
      'MODIFICATION',
      'ADMINISTRATION',
      'utilisateurs',
      id,
      `Mise à jour du compte utilisateur ${updated.prenom} ${updated.nom} (Email: ${updated.email}, Statut: ${updated.statut})`
    );
    return updated;
  };

  const deleteUtilisateur = (id: string) => {
    const res = authService.deleteUserControlled(id);
    if (res.success) {
      setUtilisateurs(authService.getAllUsers());
      fetch(`/api/administration/utilisateurs?id=${id}`, { method: 'DELETE' })
        .catch(err => console.warn('[Supabase Sync Delete User Error]:', err));
      logOperation(
        'SUPPRESSION',
        'ADMINISTRATION',
        'utilisateurs',
        id,
        `Suppression contrôlée de l'utilisateur ID: ${id}`
      );
    }
    return res;
  };

  const getUserSessions = (userId: string) => {
    return authService.getSessionsForUser(userId);
  };

  const revokeSession = (sessionId: string) => {
    const res = authService.revokeSession(sessionId);
    if (res) {
      logOperation(
        'MODIFICATION',
        'ADMINISTRATION',
        'user_sessions',
        sessionId,
        `Révocation manuelle de la session ID: ${sessionId}`
      );
    }
    return res;
  };

  // ==========================================
  // GESTION MATRICE RBAC
  // ==========================================

  const persistMatrixToServer = (matrix: RolePermission[]) => {
    fetch('/api/administration/matrice', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ matrix })
    })
      .then(async r => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          showToast(j.error || 'La matrice n’a pas pu être enregistrée sur le serveur.', 'error');
        }
      })
      .catch(() => showToast('Matrice non synchronisée (réseau).', 'error'));
  };

  const updateRolePermission = (roleId: string, permissionId: string, grant: boolean) => {
    authService.updateRolePermission(roleId, permissionId, grant);
    setRolePermissions(authService.getRolePermissions());
    persistMatrixToServer(authService.getRolePermissions());
    logOperation(
      'MODIFICATION',
      'ADMINISTRATION',
      'role_permissions',
      roleId,
      `Modification du privilège ${permissionId} pour le rôle ${roleId} : ${grant ? 'ACCORDÉ' : 'RÉVOQUÉ'}`
    );
  };

  const saveRbacMatrix = (matrix: RolePermission[]) => {
    authService.saveConfigurableMatrix(matrix);
    setRolePermissions(authService.getRolePermissions());
    persistMatrixToServer(authService.getRolePermissions());
    logOperation(
      'MODIFICATION',
      'ADMINISTRATION',
      'role_permissions',
      'matrix',
      `Enregistrement global de la nouvelle matrice de permissions RBAC`
    );
  };

  // ==========================================
  // CHANTIERS & DOCUMENTS
  // ==========================================

  const addChantier = (data: Partial<Chantier>) => {
    const tempId = `cht-${Date.now()}`;
    const newChantier: Chantier = {
      id: tempId,
      entreprise_id: entreprise.id,
      code_chantier: data.code_chantier || `CHT-ALG-${new Date().getFullYear()}-${allChantiers.length + 1}`,
      nom_projet: data.nom_projet || 'Nouveau Chantier',
      description: data.description || '',
      wilaya: data.wilaya || 'Alger (16)',
      commune: data.commune || 'Alger Centre',
      adresse_site: data.adresse_site || 'Site en cours de viabilisation',
      superficie_terrain_m2: data.superficie_terrain_m2 || 3500,
      surface_plancher_m2: data.surface_plancher_m2 || 12000,
      nombre_logements: data.nombre_logements || 60,
      nombre_locaux_commerciaux: data.nombre_locaux_commerciaux || 4,
      nombre_niveaux: data.nombre_niveaux || '2SS + RDC + 8 ÉTAGES',
      permis_construire_ref: data.permis_construire_ref || 'En cours d’instruction APC',
      date_ouverture_chantier: data.date_ouverture_chantier || new Date().toISOString().split('T')[0],
      date_livraison_prevue: data.date_livraison_prevue || '2027-12-31',
      budget_global_prevu: data.budget_global_prevu || 1000000000,
      budget_engage: 0,
      statut: data.statut || 'ETUDE_FONCIERE',
      taux_avancement_physique: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setAllChantiers(prev => [...prev, newChantier]);

    // Synchronisation en temps réel avec Supabase
    fetch('/api/chantiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newChantier)
    })
    .then(res => res.json())
    .then(dbChantier => {
      if (dbChantier?.id) {
        setAllChantiers(prev => prev.map(c => c.id === tempId ? { ...c, ...dbChantier } : c));
      }
    })
    .catch(err => console.warn('[Supabase Add Chantier Error]:', err));

    logOperation(
      'CREATION',
      'CHANTIERS',
      'chantiers',
      newChantier.id,
      `Création de la nouvelle entité de chantier : "${newChantier.nom_projet}" (${newChantier.wilaya})`,
      newChantier.id
    );
  };

  const updateChantier = (id: string, data: Partial<Chantier>) => {
    setAllChantiers(prev => prev.map(c => {
      if (c.id === id) {
        const updated = { ...c, ...data, updated_at: new Date().toISOString() };
        logOperation(
          'MODIFICATION',
          'CHANTIERS',
          'chantiers',
          id,
          `Mise à jour des paramètres du chantier "${updated.nom_projet}"`,
          id
        );
        return updated;
      }
      return c;
    }));

    // Synchronisation en temps réel avec Supabase
    fetch('/api/chantiers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...data })
    }).catch(err => console.warn('[Supabase Update Chantier Error]:', err));
  };

  // ==========================================
  // MESSAGERIE & CANAUX
  // ==========================================
  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return messages.filter(m => !m.lu && m.expediteur_id !== currentUser.id && (m.destinataire_id === currentUser.id || !m.destinataire_id)).length;
  }, [messages, currentUser]);

  useEffect(() => {
    let isMounted = true;
    const fetchMessages = async () => {
      try {
        const res = await fetch('/api/messagerie');
        if (res.ok) {
          const data: ChatMessage[] = await res.json();
          if (isMounted) setMessages(data);
        }
      } catch (err) {
        // silence polling error
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 6000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const envoyerMessage = async (msgData: Omit<ChatMessage, 'id' | 'created_at' | 'lu'>): Promise<ChatMessage> => {
    const tempId = `msg-${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      ...msgData,
      id: tempId,
      lu: false,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMsg]);

    try {
      const res = await fetch('/api/messagerie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msgData)
      });
      if (res.ok) {
        const savedMsg: ChatMessage = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? savedMsg : m));
        return savedMsg;
      }
    } catch (err) {
      console.error('[AppContext envoyerMessage Error]', err);
    }
    return optimisticMsg;
  };

  const marquerMessageLu = useCallback((id: string) => {
    setMessages(prev => {
      const target = prev.find(m => m.id === id);
      if (!target || target.lu) return prev;
      return prev.map(m => m.id === id ? { ...m, lu: true } : m);
    });
    fetch('/api/messagerie', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, lu: true })
    }).catch(err => console.warn('[AppContext marquerMessageLu Error]', err));
  }, []);

  const marquerConversationLue = useCallback((conversationId: string) => {
    setMessages(prev => {
      const hasUnread = prev.some(m => (m.conversation_id === conversationId || (conversationId.startsWith('chantier_') && m.chantier_id === conversationId.replace('chantier_', ''))) && !m.lu);
      if (!hasUnread) return prev;
      return prev.map(m => (m.conversation_id === conversationId || (conversationId.startsWith('chantier_') && m.chantier_id === conversationId.replace('chantier_', ''))) ? { ...m, lu: true } : m);
    });
    fetch('/api/messagerie', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversationId, lu: true })
    }).catch(err => console.warn('[AppContext marquerConversationLue Error]', err));
  }, []);

  const creerGroupeDiscussion = async (
    nom: string,
    description: string,
    participantsIds: string[]
  ): Promise<{ success: boolean; group?: ChatGroupInfo; error?: string }> => {
    if (!currentUser) return { success: false, error: 'Utilisateur non connecté' };
    if (!nom.trim()) return { success: false, error: 'Le nom du groupe est obligatoire' };

    const uniqueParticipants = Array.from(new Set([currentUser.id, ...participantsIds]));
    if (uniqueParticipants.length < 2) {
      return { success: false, error: 'Veuillez sélectionner au moins un collaborateur supplémentaire pour le groupe.' };
    }

    const groupId = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const groupInfo: ChatGroupInfo = {
      id: groupId,
      nom: nom.trim(),
      description: description.trim(),
      createur_id: currentUser.id,
      createur_nom: `${currentUser.prenom} ${currentUser.nom}`,
      participants_ids: uniqueParticipants,
      created_at: new Date().toISOString()
    };

    const participantNames = utilisateurs
      .filter(u => uniqueParticipants.includes(u.id))
      .map(u => `${u.prenom} ${u.nom}`);

    await envoyerMessage({
      conversation_id: `groupe_${groupId}`,
      type: 'GROUPE',
      expediteur_id: currentUser.id,
      expediteur_nom: `${currentUser.prenom} ${currentUser.nom}`,
      expediteur_role: currentUser.poste || 'Collaborateur BatiProm',
      contenu: `Groupe créé par ${currentUser.prenom} ${currentUser.nom}.\nMembres inclus (${uniqueParticipants.length}) : ${participantNames.join(', ')}.`,
      group_info: groupInfo
    });

    return { success: true, group: groupInfo };
  };

  const pushNotifications = (newNotifs: Notification[]) => {
    if (!newNotifs || newNotifs.length === 0) return;
    setNotifications(prev => [...newNotifs, ...prev]);

    // Envoi automatique par email à l'administrateur via Resend si activé dans les paramètres
    if (parametresGeneraux.notifications_config?.email_actif === false) return;

    const adminUser = utilisateurs.find(
      u =>
        u.role_id === 'role-admin' ||
        u.role_id === 'e1765d0a-e4f1-6f94-9f3c-d757a576d60e' ||
        (u.poste?.toLowerCase().includes('admin') ?? false)
    );
    const adminEmail = adminUser?.email || '';
    const auteurNom = currentUser ? `${currentUser.prenom} ${currentUser.nom}` : undefined;

    // Éviter les doublons d'email si plusieurs notifications similaires sont créées en un seul lot
    const seenTitres = new Set<string>();
    newNotifs.forEach(notif => {
      if (seenTitres.has(notif.titre)) return;
      seenTitres.add(notif.titre);

      fetch('/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: adminEmail,
          titre: notif.titre,
          message: notif.message,
          type: notif.type,
          module: notif.module,
          chantier_nom: notif.chantier_nom,
          auteur: auteurNom
        })
      }).catch(err => {
        console.warn('[Email Notification] Échec envoi:', err);
      });
    });
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, lu: true, date_lecture: new Date().toISOString() } : n));
  };

  const markAllNotificationsAsRead = () => {
    const nowIso = new Date().toISOString();
    setNotifications(prev =>
      prev.map(n =>
        isNotificationRelevantForUser(n, currentUser)
          ? { ...n, lu: true, date_lecture: nowIso }
          : n
      )
    );
  };

  const notifierDemandeChantier = ({
    titre,
    message,
    module,
    chantierId,
    chantierNom,
    entiteType,
    entiteId,
    lienAction,
    servicesCentraux,
    priorite = 'HAUTE',
  }: {
    titre: string;
    message: string;
    module: ModuleCode;
    chantierId?: string;
    chantierNom?: string;
    entiteType?: 'DEMANDE_ACHAT' | 'DEROGATION_POINTAGE' | 'CONGE' | 'TRANSFERT_STOCK' | 'MATERIEL' | 'SITUATION_TRAVAUX' | 'RAPPORT' | 'AUTRE';
    entiteId?: string;
    lienAction?: string;
    servicesCentraux: Array<{ id?: string; role: string; nom: string }>;
    priorite?: 'BASSE' | 'NORMALE' | 'HAUTE' | 'URGENTE';
  }) => {
    const nowIso = new Date().toISOString();
    const demandeurNom = currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Agent de Chantier';
    const demandeurRole = currentUser?.poste || 'Chantier';
    const notifsToAdd: Notification[] = [];

    // 1. Notification au Directeur Général (Validation requise & bloquante)
    notifsToAdd.push({
      id: `notif-dir-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      titre: `[VALIDATION DIRECTION REQUISE] ${titre}`,
      message: `${message}\n\n⚠️ Origine : Chantier "${chantierNom || 'Non spécifié'}" — Émis par ${demandeurNom} (${demandeurRole}). En attente de validation souveraine de la Direction Générale.`,
      type: 'VALIDATION_REQUISE',
      module: module,
      priorite: priorite,
      statut_validation: 'EN_ATTENTE',
      expediteur_id: currentUser?.id,
      expediteur_nom: demandeurNom,
      expediteur_role: demandeurRole,
      destinataire_id: 'user-admin',
      destinataire_role: 'ADMINISTRATEUR',
      destinataire_nom: 'Directeur Général (Siège Central)',
      chantier_id: chantierId,
      chantier_nom: chantierNom,
      lu: false,
      lien_action: lienAction,
      entite_type: entiteType,
      entite_id: entiteId,
      created_at: nowIso,
      historique_actions: [
        {
          id: `act-init-${Date.now()}`,
          date: nowIso,
          auteur: demandeurNom,
          action: 'Demande soumise depuis le chantier - En attente arbitrage Direction'
        }
      ]
    });

    // 2. Notifications aux services centraux concernés pour information préalable
    servicesCentraux.forEach((svc, idx) => {
      notifsToAdd.push({
        id: `notif-svc-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        titre: `[INFO DIRECTION & SERVICE] ${titre}`,
        message: `${message}\n\nℹ️ Information de suivi : Cette demande émise par le chantier "${chantierNom || ''}" est actuellement en attente d'arbitrage par la Direction Générale avant exécution opérationnelle.`,
        type: 'INFO',
        module: module,
        priorite: 'NORMALE',
        statut_validation: 'EN_ATTENTE',
        expediteur_id: currentUser?.id,
        expediteur_nom: demandeurNom,
        expediteur_role: demandeurRole,
        destinataire_id: svc.id,
        destinataire_role: svc.role,
        destinataire_nom: svc.nom,
        chantier_id: chantierId,
        chantier_nom: chantierNom,
        lu: false,
        lien_action: lienAction,
        entite_type: entiteType,
        entite_id: entiteId,
        created_at: nowIso
      });
    });

    pushNotifications(notifsToAdd);
  };

  const traiterValidationNotificationDirection = (
    notifId: string,
    decision: 'VALIDER' | 'REFUSER',
    motif?: string
  ): { success: boolean; message: string } => {
    const isDirection = isUserAdmin(currentUser) || currentUser?.poste?.includes('Directeur') || currentUser?.type === 'CENTRAL';
    if (!isDirection) {
      return {
        success: false,
        message: 'Sécurité : Seul le Directeur Général ou l’Administrateur Central est habilité à arbitrer cette demande.'
      };
    }

    const notif = notifications.find(n => n.id === notifId);
    if (!notif) {
      return { success: false, message: 'Notification introuvable.' };
    }

    const nowIso = new Date().toISOString();
    const dirNom = currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Directeur Général';
    const nouveauStatutVal: 'VALIDE' | 'REFUSE' = decision === 'VALIDER' ? 'VALIDE' : 'REFUSE';

    const actionHist: NotificationActionHistory = {
      id: `act-dir-${Date.now()}`,
      date: nowIso,
      auteur: `${dirNom} (Direction Générale)`,
      action: decision === 'VALIDER' ? 'Approbation accordée par la Direction Générale' : 'Refus prononcé par la Direction Générale',
      commentaire: motif || (decision === 'VALIDER' ? 'Demande visée et autorisée.' : 'Rejeté par la Direction.')
    };

    // 1. Mettre à jour la notification ciblée ainsi que les notifications sœurs (même entité)
    setNotifications(prev => prev.map(n => {
      if (n.id === notifId || (notif.entite_id && n.entite_id === notif.entite_id)) {
        return {
          ...n,
          statut_validation: nouveauStatutVal,
          lu: true,
          date_lecture: nowIso,
          historique_actions: [...(n.historique_actions || []), actionHist]
        };
      }
      return n;
    }));

    // 2. Débloquer ou rejeter l'entité sous-jacente selon son type
    if (notif.entite_type === 'DEMANDE_ACHAT' && notif.entite_id) {
      setDemandesAchat(prev => prev.map(da => {
        if (da.id === notif.entite_id) {
          const nextStatut: StatutDemandeAchat = decision === 'VALIDER' ? 'EN_ATTENTE_COMPTABILITE' : 'REFUSEE';
          return {
            ...da,
            statut: nextStatut,
            historique_validations: [
              ...da.historique_validations,
              {
                id: `hist-dir-${Date.now()}`,
                statut_precedent: da.statut,
                nouveau_statut: nextStatut,
                auteur_id: currentUser?.id || 'user-admin',
                auteur_nom: dirNom,
                auteur_role: 'Directeur Général',
                date: nowIso,
                commentaire: decision === 'VALIDER'
                  ? (motif || 'Autorisation accordée par la Direction Générale. Transmission à la Comptabilité pour visa budgétaire.')
                  : (motif || 'Refusé par la Direction Générale.')
              }
            ],
            updated_at: nowIso
          };
        }
        return da;
      }));
    } else if (notif.entite_type === 'DEROGATION_POINTAGE' && notif.entite_id) {
      setDemandesDerogation(prev => prev.map(d => {
        if (d.id === notif.entite_id) {
          return {
            ...d,
            statut_demande_approbation: decision === 'VALIDER' ? 'VALIDEE' : 'REFUSEE',
            traite_par_id: currentUser?.id || 'user-admin',
            traite_par_nom: `${dirNom} (Direction Générale)`,
            date_traitement: nowIso,
            motif_refus: decision === 'REFUSER' ? (motif || 'Refus Direction') : undefined
          };
        }
        return d;
      }));
    } else if (notif.entite_type === 'CONGE' && notif.entite_id) {
      setCongesAbsences(prev => prev.map(c => {
        if (c.id === notif.entite_id) {
          return {
            ...c,
            statut: decision === 'VALIDER' ? 'VALIDE' : 'REFUSE',
            valide_par_nom: `${dirNom} (Direction Générale)`
          };
        }
        return c;
      }));
    } else if (notif.entite_type === 'SITUATION_TRAVAUX' && notif.entite_id) {
      setSituationsTravaux(prev => prev.map(s => {
        if (s.id === notif.entite_id) {
          return {
            ...s,
            statut: decision === 'VALIDER' ? 'VISEE_DIRECTEUR' : 'BROUILLON',
            valide_par_nom: `${dirNom} (Direction Générale)`
          };
        }
        return s;
      }));
    }

    // 3. Émettre les notifications de retour (Feedback)
    const feedbackNotifs: Notification[] = [];

    // Notification au demandeur du chantier
    if (notif.expediteur_id) {
      feedbackNotifs.push({
        id: `notif-fb-dem-${Date.now()}`,
        titre: decision === 'VALIDER' ? `[VALIDÉ PAR DIRECTION] ${notif.titre.replace(/\[.*?\]\s*/g, '')}` : `[REFUSÉ PAR DIRECTION] ${notif.titre.replace(/\[.*?\]\s*/g, '')}`,
        message: decision === 'VALIDER'
          ? `Votre demande concernant le chantier "${notif.chantier_nom || ''}" a été APPROUVÉE par la Direction Générale (${dirNom}). Les services centraux concernés ont été notifiés pour le traitement opérationnel.`
          : `Votre demande concernant le chantier "${notif.chantier_nom || ''}" a été REFUSÉE par la Direction Générale. Motif : ${motif || 'Non spécifié'}.`,
        type: decision === 'VALIDER' ? 'INFO' : 'AVERTISSEMENT',
        module: notif.module,
        priorite: 'HAUTE',
        destinataire_id: notif.expediteur_id,
        destinataire_nom: notif.expediteur_nom,
        destinataire_role: notif.expediteur_role,
        chantier_id: notif.chantier_id,
        chantier_nom: notif.chantier_nom,
        lu: false,
        created_at: nowIso
      });
    }

    // Notification aux services centraux
    feedbackNotifs.push({
      id: `notif-fb-svc-${Date.now()}`,
      titre: decision === 'VALIDER' ? `[VISA DIRECTION ACCORDÉ] Dossier chantier débloqué` : `[VISA DIRECTION REFUSÉ] Dossier chantier classé`,
      message: decision === 'VALIDER'
        ? `La Direction Générale a validé la demande du chantier "${notif.chantier_nom || ''}" (${notif.titre.replace(/\[.*?\]\s*/g, '')}). Vous pouvez désormais finaliser les opérations administratives et logistiques.`
        : `La Direction Générale a refusé la demande du chantier "${notif.chantier_nom || ''}". Motif : ${motif || 'Non spécifié'}. Traitement arrêté.`,
      type: decision === 'VALIDER' ? 'INFO' : 'AVERTISSEMENT',
      module: notif.module,
      priorite: 'NORMALE',
      destinataire_role: `RESPONSABLE_${notif.module}`,
      chantier_id: notif.chantier_id,
      chantier_nom: notif.chantier_nom,
      lu: false,
      created_at: nowIso
    });

    pushNotifications(feedbackNotifs);

    logOperation(
      decision === 'VALIDER' ? 'APPROBATION_TECHNIQUE' : 'MODIFICATION',
      notif.module,
      'notifications_direction',
      notifId,
      `Décision souveraine de la Direction Générale (${decision}) sur demande chantier "${notif.chantier_nom || 'Général'}" : ${notif.titre}. ${motif ? `Motif: ${motif}` : ''}`,
      notif.chantier_id
    );

    return {
      success: true,
      message: decision === 'VALIDER'
        ? 'Demande validée avec succès par la Direction Générale. Notification transmise au chantier et aux services centraux.'
        : 'Demande refusée par la Direction Générale. Notification d’information transmise.'
    };
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter(n => {
      if (n.lu) return false;
      if (!isNotificationRelevantForUser(n, currentUser)) return false;
      if (selectedChantierId !== 'ALL' && n.chantier_id && n.chantier_id !== selectedChantierId) {
        return false;
      }
      return true;
    }).length;
  }, [notifications, selectedChantierId, currentUser]);

  const addDocument = (doc: Omit<DocumentGED, 'id' | 'created_at' | 'updated_at' | 'uploade_par_id' | 'uploade_par_nom'>) => {
    const targetChantierId = doc.chantier_id || (selectedChantierId !== 'ALL' ? selectedChantierId : undefined);
    const targetChantier = allChantiers.find(c => c.id === targetChantierId);

    const newDoc: DocumentGED = {
      ...doc,
      id: `doc-${Date.now()}`,
      chantier_id: targetChantierId,
      chantier_nom: targetChantier?.nom_projet || 'Siège Central',
      uploade_par_id: currentUser?.id || 'system',
      uploade_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Système',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setDocuments(prev => [newDoc, ...prev]);

    logOperation(
      'CREATION',
      'DOCUMENTS',
      'documents_ged',
      newDoc.id,
      `Téléversement du document GED "${newDoc.titre}" (Catégorie: ${newDoc.categorie})`,
      targetChantierId
    );
  };

  // ==========================================
  // PARAMÈTRES DE L'ENTREPRISE & INFORMATIONS BANCAIRES
  // ==========================================

  const updateEntreprise = (updates: Partial<Entreprise>) => {
    setEntreprise(prev => {
      const updated = { ...prev, ...updates, updated_at: new Date().toISOString() };
      logOperation(
        'MODIFICATION',
        'PARAMETRES',
        'entreprises',
        updated.id,
        `Mise à jour des paramètres légaux et administratifs de l'entreprise : ${updated.raison_sociale}`
      );
      return updated;
    });

    // Synchronisation en temps réel avec Supabase
    fetch('/api/entreprise', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: entreprise.id, ...updates })
    }).catch(err => console.warn('[Supabase Sync Entreprise Error]:', err));
  };

  const addCompteBancaire = (data: Omit<CompteBancaire, 'id' | 'created_at' | 'updated_at'>) => {
    const tempId = `cpt-${Date.now()}`;
    const newAccount: CompteBancaire = {
      ...data,
      id: tempId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    setComptesBancaires(prev => {
      if (newAccount.is_compte_principal) {
        return [newAccount, ...prev.map(c => ({ ...c, is_compte_principal: false }))];
      }
      return [newAccount, ...prev];
    });

    // Synchronisation Supabase en temps réel
    fetch('/api/comptes-bancaires', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(dbAccount => {
      if (dbAccount?.id) {
        setComptesBancaires(prev => prev.map(c => c.id === tempId ? { ...c, ...dbAccount } : c));
      }
    })
    .catch(err => console.warn('[Supabase Sync Add Compte Bancaire Error]:', err));

    logOperation(
      'CREATION',
      'PARAMETRES',
      'comptes_bancaires',
      newAccount.id,
      `Ajout du compte bancaire ${newAccount.nom_banque} - RIB: ${newAccount.rib}`
    );
  };

  const updateCompteBancaire = (id: string, updates: Partial<CompteBancaire>) => {
    setComptesBancaires(prev => prev.map(c => {
      if (c.id === id) {
        return { ...c, ...updates, updated_at: new Date().toISOString() };
      }
      if (updates.is_compte_principal && c.id !== id) {
        return { ...c, is_compte_principal: false };
      }
      return c;
    }));
    logOperation(
      'MODIFICATION',
      'PARAMETRES',
      'comptes_bancaires',
      id,
      `Mise à jour des coordonnées bancaires ID: ${id}`
    );
  };

  const deleteCompteBancaire = (id: string) => {
    const target = comptesBancaires.find(c => c.id === id);
    setComptesBancaires(prev => prev.filter(c => c.id !== id));
    fetch(`/api/comptes-bancaires?id=${id}`, { method: 'DELETE' })
      .catch(err => console.warn('[Supabase Delete Compte Bancaire Error]:', err));
    logOperation(
      'SUPPRESSION',
      'PARAMETRES',
      'comptes_bancaires',
      id,
      `Suppression du compte bancaire : ${target?.nom_banque} (${target?.rib})`
    );
  };

  const updateParametresGeneraux = (updates: Partial<ParametresGeneraux>) => {
    setParametresGeneraux(prev => {
      const updated = { ...prev, ...updates, updated_at: new Date().toISOString() };
      logOperation(
        'MODIFICATION',
        'PARAMETRES',
        'parametres_generaux',
        updated.id,
        `Mise à jour des paramètres généraux (Langue, Devise, Horaires, Pointage, Notifications)`
      );
      return updated;
    });

    // Synchronisation en temps réel avec Supabase
    fetch('/api/parametres', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: parametresGeneraux.id, ...updates })
    }).catch(err => console.warn('[Supabase Sync Parametres Error]:', err));
  };

  const deleteChantierControlled = (id: string): { success: boolean; message: string } => {
    const chantier = allChantiers.find(c => c.id === id);
    if (!chantier) {
      return { success: false, message: 'Chantier introuvable.' };
    }
    // Règle de gestion : interdire la suppression si le chantier a des engagements financiers ou travaux en cours
    if (chantier.budget_engage > 0 || chantier.taux_avancement_physique > 0) {
      return {
        success: false,
        message: `Suppression bloquée : Le chantier "${chantier.nom_projet}" a des engagements engagés (${chantier.budget_engage.toLocaleString()} DZD) et un avancement de ${chantier.taux_avancement_physique}%. Seuls les chantiers sans engagement peuvent être supprimés.`
      };
    }
    setAllChantiers(prev => prev.filter(c => c.id !== id));
    fetch(`/api/chantiers?id=${id}`, { method: 'DELETE' })
      .catch(err => console.warn('[Supabase Delete Chantier Error]:', err));
    logOperation(
      'SUPPRESSION',
      'CHANTIERS',
      'chantiers',
      id,
      `Suppression contrôlée du chantier "${chantier.nom_projet}"`
    );
    return { success: true, message: `Le chantier "${chantier.nom_projet}" a été supprimé avec succès.` };
  };

  // ==========================================
  // RESSOURCES HUMAINES & POINTAGE CHANTIERS
  // ==========================================

  const addEmploye = (data: Omit<Employe, 'id' | 'created_at' | 'updated_at'>): Employe => {
    const newId = `emp-${Date.now()}`;
    const targetChantier = allChantiers.find(c => c.id === data.chantier_actuel_id);
    const nowIso = new Date().toISOString();

    const newEmploye: Employe = {
      ...data,
      id: newId,
      chantier_actuel_nom: targetChantier?.nom_projet || 'Chantier non assigné',
      created_at: nowIso,
      updated_at: nowIso
    };

    setEmployes(prev => [newEmploye, ...prev]);

    // Synchronisation en direct avec Supabase
    fetch('/api/rh/employes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEmploye)
    })
    .then(res => res.json())
    .then(dbEmp => {
      if (dbEmp?.id) {
        setEmployes(prev => prev.map(e => e.id === newId ? { ...e, ...dbEmp } : e));
      }
    })
    .catch(err => console.warn('[Supabase Sync Add Employe Error]:', err));

    // Enregistrement automatique de l'affectation initiale
    const newAffectation: AffectationHistorique = {
      id: `aff-${Date.now()}`,
      employe_id: newId,
      employe_nom: `${newEmploye.nom} ${newEmploye.prenom}`,
      employe_matricule: newEmploye.matricule,
      chantier_cible_id: data.chantier_actuel_id,
      chantier_cible_nom: targetChantier?.nom_projet || 'Chantier affecté',
      date_effet: data.date_affectation_actuelle || data.date_embauche,
      motif: 'Recrutement et affectation initiale sur chantier',
      valide_par_id: currentUser?.id || 'user-rh',
      valide_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable RH',
      created_at: nowIso
    };
    setAffectationsHistorique(prev => [newAffectation, ...prev]);

    // Notification envoyée au Conducteur de travaux du chantier
    if (targetChantier?.conducteur_travaux_id) {
      const notifCt: Notification = {
        id: `notif-${Date.now()}`,
        titre: 'Nouvel ouvrier affecté à votre chantier',
        message: `${newEmploye.nom} ${newEmploye.prenom} (${newEmploye.categorie}) a été recruté et affecté à ${targetChantier.nom_projet}. Il figure désormais dans votre liste de pointage quotidien.`,
        type: 'INFO',
        module: 'RH',
        chantier_id: targetChantier.id,
        chantier_nom: targetChantier.nom_projet,
        destinataire_id: targetChantier.conducteur_travaux_id,
        lu: false,
        created_at: nowIso
      };
      pushNotifications([notifCt]);
    }

    logOperation(
      'CREATION',
      'RH',
      'rh_employes',
      newId,
      `Recrutement et création du dossier employé : ${newEmploye.nom} ${newEmploye.prenom} (${newEmploye.matricule}, ${newEmploye.categorie}) affecté à ${targetChantier?.nom_projet}`,
      data.chantier_actuel_id
    );

    return newEmploye;
  };

  const updateEmploye = (id: string, updates: Partial<Employe>) => {
    setEmployes(prev => prev.map(emp => {
      if (emp.id === id) {
        const updated = { ...emp, ...updates, updated_at: new Date().toISOString() };
        logOperation(
          'MODIFICATION',
          'RH',
          'rh_employes',
          id,
          `Mise à jour du dossier employé : ${updated.nom} ${updated.prenom} (${updated.matricule})`,
          updated.chantier_actuel_id
        );
        return updated;
      }
      return emp;
    }));

    // Synchronisation en direct avec Supabase
    fetch('/api/rh/employes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates })
    }).catch(err => console.warn('[Supabase Sync Update Employe Error]:', err));
  };

  const transfererEmploye = (employeId: string, chantierCibleId: string, motif: string, dateEffet: string) => {
    const employe = employes.find(e => e.id === employeId);
    const chantierCible = allChantiers.find(c => c.id === chantierCibleId);
    const sourceChantier = allChantiers.find(c => c.id === employe?.chantier_actuel_id);

    if (!employe || !chantierCible) return;

    const nowIso = new Date().toISOString();

    // 1. Mettre à jour l'employé
    setEmployes(prev => prev.map(e => {
      if (e.id === employeId) {
        return {
          ...e,
          chantier_actuel_id: chantierCibleId,
          chantier_actuel_nom: chantierCible.nom_projet,
          date_affectation_actuelle: dateEffet,
          updated_at: nowIso
        };
      }
      return e;
    }));

    // 2. Enregistrer l'historique d'affectation
    const newAff: AffectationHistorique = {
      id: `aff-${Date.now()}`,
      employe_id: employe.id,
      employe_nom: `${employe.nom} ${employe.prenom}`,
      employe_matricule: employe.matricule,
      chantier_source_id: sourceChantier?.id,
      chantier_source_nom: sourceChantier?.nom_projet,
      chantier_cible_id: chantierCible.id,
      chantier_cible_nom: chantierCible.nom_projet,
      date_effet: dateEffet,
      motif,
      valide_par_id: currentUser?.id || 'user-rh',
      valide_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable RH',
      created_at: nowIso
    };
    setAffectationsHistorique(prev => [newAff, ...prev]);

    // 3. Notification au conducteur du chantier cible
    if (chantierCible.conducteur_travaux_id) {
      pushNotifications([
        {
          id: `notif-${Date.now()}-transfert`,
          titre: 'Transfert d’ouvrier vers votre chantier',
          message: `${employe.nom} ${employe.prenom} (${employe.categorie}) a été transféré vers ${chantierCible.nom_projet} à compter du ${dateEffet}. Motif : ${motif}`,
          type: 'INFO',
          module: 'RH',
          chantier_id: chantierCible.id,
          chantier_nom: chantierCible.nom_projet,
          destinataire_id: chantierCible.conducteur_travaux_id,
          lu: false,
          created_at: nowIso
        }
      ]);
    }

    logOperation(
      'MODIFICATION',
      'RH',
      'rh_affectations_historique',
      newAff.id,
      `Transfert de l'ouvrier ${employe.nom} ${employe.prenom} de "${sourceChantier?.nom_projet || 'Non affecté'}" vers "${chantierCible.nom_projet}" (Effet: ${dateEffet})`,
      chantierCible.id
    );
  };

  const addCongeAbsence = (data: Omit<CongeAbsence, 'id' | 'created_at'>) => {
    const newConge: CongeAbsence = {
      ...data,
      id: `cng-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    setCongesAbsences(prev => [newConge, ...prev]);

    logOperation(
      'CREATION',
      'RH',
      'rh_conges_absences',
      newConge.id,
      `Déclaration d'absence/congé pour ${data.employe_nom} (${data.type}, du ${data.date_debut} au ${data.date_fin})`,
      data.chantier_id
    );

    if (data.chantier_id) {
      const cNom = allChantiers.find(c => c.id === data.chantier_id)?.nom_projet || 'Chantier';
      notifierDemandeChantier({
        titre: `Demande Congé/Absence : ${data.employe_nom} (${data.type})`,
        message: `Demande de congé/absence déposée pour l'employé de chantier ${data.employe_nom} du ${data.date_debut} au ${data.date_fin}. Motif : ${data.motif || 'Non renseigné'}.`,
        module: 'RH',
        chantierId: data.chantier_id,
        chantierNom: cNom,
        entiteType: 'CONGE',
        entiteId: newConge.id,
        lienAction: '/rh',
        servicesCentraux: [
          { id: 'user-rh', role: 'RESPONSABLE_RH', nom: 'Nadia Benali (Service RH)' }
        ]
      });
    }
  };

  const updateCongeStatut = (id: string, statut: 'VALIDE' | 'REFUSE') => {
    setCongesAbsences(prev => prev.map(c => {
      if (c.id === id) {
        const updated = {
          ...c,
          statut,
          valide_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable RH'
        };
        logOperation(
          statut === 'VALIDE' ? 'APPROBATION_TECHNIQUE' : 'MODIFICATION',
          'RH',
          'rh_conges_absences',
          id,
          `Décision RH sur demande de congé/absence (${statut}) pour ${c.employe_nom}`,
          c.chantier_id
        );
        return updated;
      }
      return c;
    }));
  };

  const enregistrerPointage = (
    chantierId: string,
    date: string,
    nouvellesLignes: PointageLigne[]
  ): { success: boolean; message: string; locked?: boolean } => {
    const heureLimite = parametresGeneraux.heure_limite_pointage || '08:15';
    const isLocked = simulatedPointageTime > heureLimite;
    const isSuperUser = isUserAdmin(currentUser) || currentUser?.role_id === 'role-rh' || currentUser?.role_id === '47481389-df1b-1ae3-cebc-9213b5db25e8';

    if (isLocked && !isSuperUser) {
      return {
        success: false,
        message: `Pointage verrouillé. L'heure limite de clôture (${heureLimite}) est dépassée. Une demande d'autorisation est requise auprès du RH.`,
        locked: true
      };
    }

    setPointages(prev => {
      // Filtrer les anciennes lignes pour ce chantier et cette date
      const others = prev.filter(p => !(p.chantier_id === chantierId && p.date === date));
      return [...others, ...nouvellesLignes];
    });

    const targetChantier = allChantiers.find(c => c.id === chantierId);

    logOperation(
      'CREATION',
      'RH',
      'rh_pointages_journaliers',
      `${chantierId}-${date}`,
      `Enregistrement de la feuille de pointage journalière du ${date} pour le chantier "${targetChantier?.nom_projet}" (${nouvellesLignes.length} ouvriers pointés)`,
      chantierId
    );

    return {
      success: true,
      message: `Feuille de pointage du ${date} enregistrée avec succès (${nouvellesLignes.length} ouvriers).`
    };
  };

  const soumettreDemandeDerogationPointage = (
    demande: Omit<DemandeDerogationPointage, 'id' | 'statut_demande_approbation' | 'created_at'>
  ) => {
    const nowIso = new Date().toISOString();
    const newDerogation: DemandeDerogationPointage = {
      ...demande,
      id: `drg-${Date.now()}`,
      statut_demande_approbation: 'EN_ATTENTE',
      created_at: nowIso
    };

    setDemandesDerogation(prev => [newDerogation, ...prev]);

    // Notification systématique : Direction Générale pour validation, Service RH pour information
    notifierDemandeChantier({
      titre: `Dérogation pointage post-clôture : ${demande.employe_nom}`,
      message: `${demande.demandeur_nom} (${demande.demandeur_role}) sollicite une modification de pointage pour l'ouvrier ${demande.employe_nom} sur le chantier "${demande.chantier_nom}" (Date: ${demande.date_pointage}). Nouveau statut demandé: ${demande.statut_demande}. Motif: ${demande.motif_demande}.`,
      module: 'RH',
      chantierId: demande.chantier_id,
      chantierNom: demande.chantier_nom,
      entiteType: 'DEROGATION_POINTAGE',
      entiteId: newDerogation.id,
      lienAction: '/pointage',
      servicesCentraux: [
        { id: 'user-rh', role: 'RESPONSABLE_RH', nom: 'Nadia Benali (Service RH)' }
      ]
    });

    logOperation(
      'CREATION',
      'RH',
      'rh_demandes_derogation',
      newDerogation.id,
      `Soumission d'une demande de dérogation post-clôture pour l'ouvrier ${demande.employe_nom} sur ${demande.chantier_nom} (Statut demandé: ${demande.statut_demande}). Motif: ${demande.motif_demande}`,
      demande.chantier_id
    );
  };

  const traiterDemandeDerogation = (
    demandeId: string,
    decision: 'VALIDER' | 'REFUSER',
    motifRefus?: string
  ) => {
    const nowIso = new Date().toISOString();
    const demande = demandesDerogation.find(d => d.id === demandeId);
    if (!demande) return;

    // 1. Mettre à jour la demande
    setDemandesDerogation(prev => prev.map(d => {
      if (d.id === demandeId) {
        return {
          ...d,
          statut_demande_approbation: decision === 'VALIDER' ? 'VALIDEE' : 'REFUSEE',
          traite_par_id: currentUser?.id || 'user-rh',
          traite_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable RH',
          date_traitement: nowIso,
          motif_refus: decision === 'REFUSER' ? motifRefus : undefined
        };
      }
      return d;
    }));

    // 2. Si VALIDÉE : Répercuter immédiatement la modification dans la table des pointages
    if (decision === 'VALIDER') {
      setPointages(prev => {
        const index = prev.findIndex(p => p.chantier_id === demande.chantier_id && p.date === demande.date_pointage && p.employe_id === demande.employe_id);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            statut: demande.statut_demande,
            heure_arrivee: demande.heure_arrivee_demandee || updated[index].heure_arrivee || '08:00',
            heures_travaillees: demande.statut_demande === 'ABSENT_INJUSTIFIE' ? 0 : 8,
            observations: `${updated[index].observations ? updated[index].observations + ' | ' : ''}Rectifié sur dérogation validée par ${currentUser?.prenom || 'RH'} ${currentUser?.nom || ''}`,
            verrouille: true,
            derogation_id: demandeId,
            updated_at: nowIso
          };
          return updated;
        } else {
          // Créer une nouvelle ligne si non existante
          const newLigne: PointageLigne = {
            id: `ptg-${Date.now()}`,
            chantier_id: demande.chantier_id,
            employe_id: demande.employe_id,
            employe_nom: demande.employe_nom,
            employe_matricule: demande.employe_matricule,
            employe_categorie: 'MANOEUVRE',
            date: demande.date_pointage,
            statut: demande.statut_demande,
            heure_arrivee: demande.heure_arrivee_demandee || '08:00',
            heures_travaillees: 8,
            observations: `Créé sur dérogation validée par ${currentUser?.prenom || 'RH'} ${currentUser?.nom || ''}`,
            saisi_par_id: currentUser?.id || 'user-rh',
            saisi_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable RH',
            verrouille: true,
            derogation_id: demandeId,
            updated_at: nowIso
          };
          return [...prev, newLigne];
        }
      });
    }

    // 3. Notification de retour au conducteur de travaux demandeur
    const notifDemandeur: Notification = {
      id: `notif-drg-res-${Date.now()}`,
      titre: decision === 'VALIDER' ? 'Dérogation de pointage ACCEPTÉE' : 'Dérogation de pointage REFUSÉE',
      message: decision === 'VALIDER'
        ? `Votre demande de modification de pointage pour ${demande.employe_nom} du ${demande.date_pointage} sur ${demande.chantier_nom} a été VALIDÉE par le Responsable RH. La feuille de présence a été mise à jour.`
        : `Votre demande de modification de pointage pour ${demande.employe_nom} a été REFUSÉE par le Responsable RH. Motif : ${motifRefus || 'Non conforme aux règles du chantier'}.`,
      type: decision === 'VALIDER' ? 'INFO' : 'AVERTISSEMENT',
      module: 'RH',
      chantier_id: demande.chantier_id,
      chantier_nom: demande.chantier_nom,
      destinataire_id: demande.demandeur_id,
      lu: false,
      created_at: nowIso
    };

    // 4. Notification d'information à l'administrateur
    const notifAdmin: Notification = {
      id: `notif-drg-admin-res-${Date.now()}`,
      titre: `Décision dérogation pointage : ${decision === 'VALIDER' ? 'Validée' : 'Refusée'}`,
      message: `La dérogation post-clôture soumise par ${demande.demandeur_nom} pour ${demande.employe_nom} (${demande.chantier_nom}) a été ${decision === 'VALIDER' ? 'validée' : 'refusée'} par ${currentUser?.prenom || 'RH'} ${currentUser?.nom || ''}.`,
      type: 'INFO',
      module: 'RH',
      chantier_id: demande.chantier_id,
      chantier_nom: demande.chantier_nom,
      destinataire_id: 'user-admin',
      lu: false,
      created_at: nowIso
    };

    pushNotifications([notifDemandeur, notifAdmin]);

    // 5. Journalisation d'audit immuable
    logOperation(
      decision === 'VALIDER' ? 'APPROBATION_TECHNIQUE' : 'MODIFICATION',
      'RH',
      'rh_demandes_derogation',
      demandeId,
      `Décision RH (${decision}) sur la demande de dérogation post-clôture pour l'ouvrier ${demande.employe_nom} sur ${demande.chantier_nom} (Date: ${demande.date_pointage}). Nouveau statut: ${demande.statut_demande}${decision === 'REFUSER' ? ` | Motif refus: ${motifRefus}` : ''}`,
      demande.chantier_id
    );
  };

  // ==========================================
  // CIRCUIT D'APPROVISIONNEMENT & ACHATS DIRECTS CHANTIERS
  // ==========================================

  const creerDemandeAchat = (data: {
    chantier_id: string;
    designation_produit: string;
    famille_article: string;
    quantite_demandee: number;
    unite_mesure: string;
    niveau_urgence: NiveauUrgence;
    justification: string;
    date_besoin_chantier: string;
    estimation_budget_dzd?: number;
  }): { success: boolean; message: string; da?: DemandeAchat } => {
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];
    const targetChantier = allChantiers.find(c => c.id === data.chantier_id);
    
    if (!targetChantier) {
      return { success: false, message: 'Chantier destinataire invalide ou introuvable.' };
    }

    // Contrôle de cloisonnement : un utilisateur chantier doit appartenir au chantier
    if (currentUser?.type === 'CHANTIER' && !currentUser.chantiers_assignes.includes(data.chantier_id)) {
      return { success: false, message: 'Vous ne pouvez émettre une DA que pour votre propre chantier assigné.' };
    }

    const nextIdNum = demandesAchat.length + 1;
    const siteCodeShort = targetChantier.code_chantier.split('-')[1] || 'CHT';
    const numeroDa = `DA-2026-${siteCodeShort}-${String(nextIdNum).padStart(4, '0')}`;

    const isChefProjet =
      currentUser?.role_id === 'role-chef-projet' ||
      currentUser?.role_id === 'c4e8f1a2-7b3d-4c9e-8f1a-2b3c4d5e6f70' ||
      (currentUser?.poste?.toLowerCase().includes('chef de projet') ?? false) ||
      (currentUser?.poste?.toLowerCase().includes('chef projet') ?? false);
    const isAdminOrCentral = currentUser?.type === 'CENTRAL';
    const initialStatut: StatutDemandeAchat = (isChefProjet || isAdminOrCentral) ? 'EN_ATTENTE_DIRECTION' : 'EN_ATTENTE_CHEF_PROJET';

    const newDa: DemandeAchat = {
      id: `da-${Date.now()}`,
      numero_da: numeroDa,
      chantier_id: data.chantier_id,
      chantier_nom: targetChantier.nom_projet,
      demandeur_id: currentUser?.id || 'user-ct',
      demandeur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Conducteur de Travaux',
      demandeur_role: isChefProjet ? 'Chef de Projet' : (currentUser?.role_id === 'role-metreur' ? 'Métreur Vérificateur' : 'Conducteur de Travaux'),
      date_demande: todayStr,
      designation_produit: data.designation_produit,
      famille_article: data.famille_article,
      quantite_demandee: data.quantite_demandee,
      unite_mesure: data.unite_mesure,
      niveau_urgence: data.niveau_urgence,
      justification: data.justification,
      date_besoin_chantier: data.date_besoin_chantier,
      estimation_budget_dzd: data.estimation_budget_dzd || 0,
      statut: initialStatut,
      historique_validations: [
        {
          id: `hist-da-${Date.now()}`,
          statut_precedent: 'BROUILLON',
          nouveau_statut: initialStatut,
          auteur_id: currentUser?.id || 'user-ct',
          auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Conducteur de Travaux',
          auteur_role: isChefProjet ? 'Chef de Projet' : (currentUser?.role_id === 'role-metreur' ? 'Métreur Vérificateur' : 'Conducteur de Travaux'),
          date: nowIso,
          commentaire: initialStatut === 'EN_ATTENTE_CHEF_PROJET'
            ? `Émission de la demande d'achat par le terrain. En attente de visa du Chef de Projet du chantier. Justification: "${data.justification}". Niveau d'urgence: ${data.niveau_urgence}.`
            : `Émission de la demande d'achat. En attente d'arbitrage de la Direction Générale. Justification: "${data.justification}". Niveau d'urgence: ${data.niveau_urgence}.`
        }
      ],
      created_at: nowIso,
      updated_at: nowIso
    };

    setDemandesAchat(prev => [newDa, ...prev]);

    if (initialStatut === 'EN_ATTENTE_CHEF_PROJET') {
      const chefProjetChantier = utilisateurs.find(
        u =>
          (u.role_id === 'role-chef-projet' || u.role_id === 'c4e8f1a2-7b3d-4c9e-8f1a-2b3c4d5e6f70') &&
          u.chantiers_assignes.includes(data.chantier_id)
      );
      const notifChef: Notification = {
        id: `notif-cp-${Date.now()}`,
        created_at: nowIso,
        titre: `Visa Chef de Projet requis : ${numeroDa} - ${data.designation_produit}`,
        message: `${newDa.demandeur_nom} (${newDa.demandeur_role}) sollicite ${data.quantite_demandee} ${data.unite_mesure} de "${data.designation_produit}" pour "${targetChantier.nom_projet}". Votre visa est requis avant transmission à la Direction.`,
        type: 'VALIDATION_REQUISE',
        priorite: data.niveau_urgence === 'CRITIQUE_ARRET_CHANTIER' ? 'URGENTE' : (data.niveau_urgence === 'URGENT' ? 'HAUTE' : 'NORMALE'),
        module: 'APPROVISIONNEMENTS',
        destinataire_id: chefProjetChantier?.id || 'role-chef-projet',
        destinataire_role: 'CHEF_PROJET',
        destinataire_nom: chefProjetChantier ? `${chefProjetChantier.prenom} ${chefProjetChantier.nom}` : 'Chef de Projet Chantier',
        chantier_id: data.chantier_id,
        chantier_nom: targetChantier.nom_projet,
        entite_type: 'DEMANDE_ACHAT',
        entite_id: newDa.id,
        statut_validation: 'EN_ATTENTE',
        lu: false,
        lien_action: '/chef-projet'
      };
      setNotifications(prev => [notifChef, ...prev]);
    } else {
      // Notification systématique : Direction Générale pour validation souveraine, Comptabilité & Approvisionnements pour information
      notifierDemandeChantier({
        titre: `Demande d'Achat : ${numeroDa} - ${data.designation_produit}`,
        message: `Le chantier "${targetChantier.nom_projet}" sollicite ${data.quantite_demandee} ${data.unite_mesure} de "${data.designation_produit}" (Urgence : ${data.niveau_urgence}, Budget estimé : ${(data.estimation_budget_dzd || 0).toLocaleString('fr-DZ')} DZD). Justification : "${data.justification}".`,
        module: 'APPROVISIONNEMENTS',
        chantierId: data.chantier_id,
        chantierNom: targetChantier.nom_projet,
        entiteType: 'DEMANDE_ACHAT',
        entiteId: newDa.id,
        lienAction: '/approvisionnements',
        priorite: data.niveau_urgence === 'CRITIQUE_ARRET_CHANTIER' ? 'URGENTE' : (data.niveau_urgence === 'URGENT' ? 'HAUTE' : 'NORMALE'),
        servicesCentraux: [
          { id: 'user-compta', role: 'RESPONSABLE_COMPTABILITE', nom: 'Farid Saidi (Comptabilité & Contrôle)' },
          { id: 'user-appro', role: 'RESPONSABLE_APPROVISIONNEMENTS', nom: 'Yacine Bouzid (Approvisionnements)' }
        ]
      });
    }

    logOperation(
      'CREATION',
      'APPROVISIONNEMENTS',
      'appro_demandes_achat',
      newDa.id,
      initialStatut === 'EN_ATTENTE_CHEF_PROJET'
        ? `Création de la Demande d'Achat ${numeroDa} pour le chantier ${targetChantier.nom_projet} (${data.quantite_demandee} ${data.unite_mesure} de ${data.designation_produit}). Transmise au Chef de Projet pour visa.`
        : `Création de la Demande d'Achat ${numeroDa} pour le chantier ${targetChantier.nom_projet} (${data.quantite_demandee} ${data.unite_mesure} de ${data.designation_produit}). Transmise à la Direction pour validation.`,
      data.chantier_id
    );

    return {
      success: true,
      message: initialStatut === 'EN_ATTENTE_CHEF_PROJET'
        ? `Demande d'achat ${numeroDa} émise avec succès. Transmise au Chef de Projet du chantier pour visa avant envoi à la Direction.`
        : `Demande d'achat ${numeroDa} émise avec succès. Notifiée au Directeur Général pour validation souveraine, et aux services Comptabilité & Approvisionnements pour information.`,
      da: newDa
    };
  };

  const validerDemandeAchatComptabilite = (
    daId: string,
    decision: 'VALIDER' | 'REFUSER',
    motif?: string
  ): { success: boolean; message: string } => {
    const da = demandesAchat.find(d => d.id === daId);
    if (!da) {
      return { success: false, message: 'Demande d’achat introuvable.' };
    }

    // RÈGLE OBLIGATOIRE : Le conducteur ne doit pas pouvoir valider sa propre demande d'achat
    if (currentUser?.id === da.demandeur_id) {
      logOperation(
        'MODIFICATION',
        'APPROVISIONNEMENTS',
        'appro_demandes_achat',
        daId,
        `[VIOLATION INTERCEPTÉE] Le demandeur ${currentUser.email} a tenté de valider sa propre demande d'achat ${da.numero_da}. Opération bloquée.`,
        da.chantier_id
      );
      return {
        success: false,
        message: 'Sécurité : Le conducteur de travaux ne peut en aucun cas valider sa propre demande d’achat (séparation des tâches requise).'
      };
    }

    // RÈGLE OBLIGATOIRE : Seule la comptabilité (ou l'administrateur) valide la demande à cette étape
    const isComptaOrAdmin = isUserAdmin(currentUser) || currentUser?.role_id === 'role-compta' || currentUser?.role_id === '86a07c80-912a-40cb-225a-5c36f3544552';
    if (!isComptaOrAdmin) {
      return {
        success: false,
        message: 'Seul le Responsable Comptabilité & Fiscalité est habilité à viser budgétairement cette demande.'
      };
    }

    const nowIso = new Date().toISOString();
    const nouveauStatut: StatutDemandeAchat = decision === 'VALIDER' ? 'VALIDEE' : 'REFUSEE';

    const newHist: DemandeAchatValidationHistorique = {
      id: `hist-da-${Date.now()}`,
      statut_precedent: da.statut,
      nouveau_statut: nouveauStatut,
      auteur_id: currentUser?.id || 'user-compta',
      auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable Comptabilité',
      auteur_role: isUserAdmin(currentUser) ? 'Administrateur Central' : 'Responsable Comptabilité & Fiscalité',
      date: nowIso,
      commentaire: decision === 'VALIDER'
        ? (motif || 'Contrôle budgétaire conforme. Imputation sur le budget prévisionnel du chantier autorisée.')
        : (motif || 'Refus pour motif budgétaire ou dépassement de ligne non justifié.')
    };

    setDemandesAchat(prev => prev.map(d => {
      if (d.id === daId) {
        return {
          ...d,
          statut: nouveauStatut,
          historique_validations: [...d.historique_validations, newHist],
          updated_at: nowIso
        };
      }
      return d;
    }));

    // Notifications automatiques selon décision
    const notifs: Notification[] = [];

    // Notification au demandeur (conducteur)
    notifs.push({
      id: `notif-da-dem-${Date.now()}`,
      titre: decision === 'VALIDER' ? `DA ${da.numero_da} VALIDÉE par la Comptabilité` : `DA ${da.numero_da} REFUSÉE par la Comptabilité`,
      message: decision === 'VALIDER'
        ? `Votre demande d'achat pour ${da.designation_produit} sur "${da.chantier_nom}" a été validée par la Comptabilité et transmise au service Approvisionnements.`
        : `Votre demande d'achat a été refusée par la Comptabilité. Motif : ${motif || 'Non spécifié'}.`,
      type: decision === 'VALIDER' ? 'INFO' : 'AVERTISSEMENT',
      module: 'APPROVISIONNEMENTS',
      chantier_id: da.chantier_id,
      chantier_nom: da.chantier_nom,
      destinataire_id: da.demandeur_id,
      lu: false,
      created_at: nowIso
    });

    // Si validée, transmission automatique au Responsable Approvisionnements (CIRCUIT ÉTAPE 5)
    if (decision === 'VALIDER') {
      notifs.push({
        id: `notif-da-appro-${Date.now()}`,
        titre: `DA ${da.numero_da} prête pour consultation et commande`,
        message: `La demande pour "${da.designation_produit}" (${da.quantite_demandee} ${da.unite_mesure}) destinée au chantier "${da.chantier_nom}" a reçu le visa comptable. Procédez aux consultations fournisseurs.`,
        type: 'VALIDATION_REQUISE',
        module: 'APPROVISIONNEMENTS',
        chantier_id: da.chantier_id,
        chantier_nom: da.chantier_nom,
        destinataire_id: 'user-appro',
        lu: false,
        created_at: nowIso
      });
    }

    pushNotifications(notifs);

    logOperation(
      decision === 'VALIDER' ? 'APPROBATION_TECHNIQUE' : 'MODIFICATION',
      'APPROVISIONNEMENTS',
      'appro_demandes_achat',
      daId,
      `Décision comptable (${decision}) sur DA ${da.numero_da} (${da.chantier_nom}). ${motif ? `Motif: ${motif}` : ''}`,
      da.chantier_id
    );

    return {
      success: true,
      message: decision === 'VALIDER'
        ? `Demande d'achat ${da.numero_da} validée par la comptabilité et transmise au Service Approvisionnements.`
        : `Demande d'achat ${da.numero_da} refusée.`
    };
  };

  const enregistrerOffresFournisseurs = (
    daId: string,
    offresData: Omit<ComparaisonOffre, 'id' | 'demande_achat_id'>[]
  ): { success: boolean; message: string } => {
    // RÈGLE OBLIGATOIRE : La comptabilité ne doit pas pouvoir effectuer les opérations réservées aux approvisionnements
    if (currentUser?.role_id === 'role-compta') {
      return {
        success: false,
        message: 'Séparation stricte : La comptabilité ne peut pas effectuer les opérations réservées au Service Approvisionnements.'
      };
    }

    const da = demandesAchat.find(d => d.id === daId);
    if (!da) return { success: false, message: 'Demande d’achat introuvable.' };

    const newOffres: ComparaisonOffre[] = offresData.map((o, idx) => ({
      ...o,
      id: `off-${Date.now()}-${idx}`,
      demande_achat_id: daId
    }));

    setComparaisonsOffres(prev => [
      ...prev.filter(item => item.demande_achat_id !== daId),
      ...newOffres
    ]);

    // Basculer la DA en cours d'approvisionnement si elle était validée
    if (da.statut === 'VALIDEE') {
      const nowIso = new Date().toISOString();
      setDemandesAchat(prev => prev.map(d => {
        if (d.id === daId) {
          return {
            ...d,
            statut: 'EN_COURS_APPROVISIONNEMENT',
            updated_at: nowIso
          };
        }
        return d;
      }));
    }

    logOperation(
      'MODIFICATION',
      'APPROVISIONNEMENTS',
      'appro_comparatifs_offres',
      daId,
      `Enregistrement de ${newOffres.length} offres fournisseurs pour la DA ${da.numero_da}`,
      da.chantier_id
    );

    return { success: true, message: 'Offres comparatives enregistrées avec succès.' };
  };

  const choisirOffreRetenue = (daId: string, offreId: string) => {
    setComparaisonsOffres(prev => prev.map(o => {
      if (o.demande_achat_id === daId) {
        return {
          ...o,
          retenu: o.id === offreId
        };
      }
      return o;
    }));
  };

  const emettreBonCommande = (data: {
    demande_achat_id: string;
    fournisseur_id: string;
    quantite_commandee: number;
    prix_unitaire_ht_dzd: number;
    taux_tva_pct?: number;
    date_livraison_prevue: string;
    delai_paiement?: string;
  }): { success: boolean; message: string; bc?: BonCommande } => {
    // RÈGLE OBLIGATOIRE : La comptabilité ne peut pas émettre de bon de commande
    if (currentUser?.role_id === 'role-compta') {
      return {
        success: false,
        message: 'Interdit : La comptabilité ne peut pas émettre de bon de commande. Cette opération est réservée au Service Approvisionnements.'
      };
    }

    const da = demandesAchat.find(d => d.id === data.demande_achat_id);
    if (!da) return { success: false, message: 'Demande d’achat introuvable.' };

    const fourn = fournisseurs.find(f => f.id === data.fournisseur_id);
    if (!fourn) return { success: false, message: 'Fournisseur introuvable.' };

    const targetChantier = allChantiers.find(c => c.id === da.chantier_id);
    if (!targetChantier) return { success: false, message: 'Chantier destinataire introuvable.' };

    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];
    const tvaPct = data.taux_tva_pct ?? 19;
    const montantHt = data.quantite_commandee * data.prix_unitaire_ht_dzd;
    const montantTva = Math.round(montantHt * (tvaPct / 100));
    const montantTtc = montantHt + montantTva;

    const bcNum = `BC-2026-${String(bonsCommande.length + 1).padStart(4, '0')}`;

    // RÈGLE DE FONCTIONNEMENT FONDAMENTALE :
    // IL N'EXISTE PAS DE MAGASIN CENTRAL. LIVRAISON DIRECTE AU MAGASIN DU CHANTIER CONCERNÉ.
    const adresseMagasinChantier = `Magasin du Chantier ${targetChantier.nom_projet}, ${targetChantier.adresse_site}, ${targetChantier.commune} (${targetChantier.wilaya})`;

    const newBc: BonCommande = {
      id: `bc-${Date.now()}`,
      numero_bc: bcNum,
      demande_achat_id: da.id,
      demande_achat_ref: da.numero_da,
      fournisseur_id: fourn.id,
      fournisseur_nom: fourn.nom_fournisseur,
      fournisseur_nif: fourn.nif,
      fournisseur_rc: fourn.rc,
      fournisseur_telephone: fourn.telephone,
      chantier_destinataire_id: da.chantier_id,
      chantier_destinataire_nom: targetChantier.nom_projet,
      adresse_livraison: adresseMagasinChantier, // STRICTEMENT DIRECT MAGASIN CHANTIER
      contact_reception_magasinier: `Magasinier du Chantier ${targetChantier.nom_projet}`,
      date_commande: todayStr,
      date_livraison_prevue: data.date_livraison_prevue,
      designation_marchandise: da.designation_produit,
      quantite_commandee: data.quantite_commandee,
      unite_mesure: da.unite_mesure,
      prix_unitaire_ht_dzd: data.prix_unitaire_ht_dzd,
      montant_total_ht_dzd: montantHt,
      taux_tva_pct: tvaPct,
      montant_tva_dzd: montantTva,
      montant_total_ttc_dzd: montantTtc,
      delai_paiement: data.delai_paiement || fourn.conditions_paiement,
      statut: 'EMIS',
      etabli_par_id: currentUser?.id || 'user-appro',
      etabli_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom} (Approvisionnements)` : 'Responsable Approvisionnements',
      created_at: nowIso
    };

    setBonsCommande(prev => [newBc, ...prev]);

    // Mettre à jour la DA liée -> STATUT "COMMANDEE"
    const newHist: DemandeAchatValidationHistorique = {
      id: `hist-da-${Date.now()}`,
      statut_precedent: da.statut,
      nouveau_statut: 'COMMANDEE',
      auteur_id: currentUser?.id || 'user-appro',
      auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable Approvisionnements',
      auteur_role: 'Responsable Approvisionnements',
      date: nowIso,
      commentaire: `Bon de commande ${bcNum} émis vers ${fourn.nom_fournisseur} pour livraison directe au magasin du chantier ${targetChantier.nom_projet}. Montant TTC : ${montantTtc.toLocaleString('fr-DZ')} DZD.`
    };

    setDemandesAchat(prev => prev.map(d => {
      if (d.id === da.id) {
        return {
          ...d,
          statut: 'COMMANDEE',
          bon_commande_id: newBc.id,
          bon_commande_ref: bcNum,
          historique_validations: [...d.historique_validations, newHist],
          updated_at: nowIso
        };
      }
      return d;
    }));

    // Notifications automatiques
    const notifMagasinier: Notification = {
      id: `notif-bc-mag-${Date.now()}`,
      titre: `Nouvelle commande en cours de livraison au magasin : ${bcNum}`,
      message: `Commande de ${data.quantite_commandee} ${da.unite_mesure} de "${da.designation_produit}" auprès de ${fourn.nom_fournisseur}. Livraison directe prévue le ${data.date_livraison_prevue} au magasin de votre chantier.`,
      type: 'INFO',
      module: 'APPROVISIONNEMENTS',
      chantier_id: da.chantier_id,
      chantier_nom: targetChantier.nom_projet,
      destinataire_id: 'user-magasinier',
      lu: false,
      created_at: nowIso
    };

    const notifCompta: Notification = {
      id: `notif-bc-cpt-${Date.now()}`,
      titre: `Bon de commande émis : ${bcNum} (${montantTtc.toLocaleString('fr-DZ')} DZD)`,
      message: `Commande passée à ${fourn.nom_fournisseur} pour le chantier "${targetChantier.nom_projet}". Engagement de dépenses enregistré.`,
      type: 'INFO',
      module: 'APPROVISIONNEMENTS',
      chantier_id: da.chantier_id,
      chantier_nom: targetChantier.nom_projet,
      destinataire_id: 'user-compta',
      lu: false,
      created_at: nowIso
    };

    pushNotifications([notifMagasinier, notifCompta]);

    logOperation(
      'CREATION',
      'APPROVISIONNEMENTS',
      'appro_bons_commande',
      newBc.id,
      `Émission du Bon de Commande ${bcNum} vers ${fourn.nom_fournisseur} pour livraison directe au magasin du chantier ${targetChantier.nom_projet} (${montantTtc} DZD TTC).`,
      da.chantier_id
    );

    return {
      success: true,
      message: `Bon de commande ${bcNum} émis avec succès pour livraison directe au magasin du chantier ${targetChantier.nom_projet}.`,
      bc: newBc
    };
  };

  const enregistrerReceptionChantier = (data: {
    bon_commande_id: string;
    numero_bl_fournisseur: string;
    quantite_recue: number;
    quantite_conforme: number;
    quantite_rejetee: number;
    conformite_qualite: 'CONFORME' | 'NON_CONFORME' | 'RESERVES';
    motif_rejet_ou_reserves?: string;
    numero_plaque_camion?: string;
    nom_chauffeur?: string;
  }): { success: boolean; message: string; br?: BonLivraisonReception } => {
    const bc = bonsCommande.find(b => b.id === data.bon_commande_id);
    if (!bc) return { success: false, message: 'Bon de commande introuvable.' };

    const targetChantier = allChantiers.find(c => c.id === bc.chantier_destinataire_id);

    // Contrôle d'accès magasinier : le magasinier ne peut réceptionner que pour son chantier
    if (currentUser?.type === 'CHANTIER' && !currentUser.chantiers_assignes.includes(bc.chantier_destinataire_id)) {
      return { success: false, message: 'Vous ne pouvez réceptionner de marchandises que pour le magasin de votre propre chantier assigné.' };
    }

    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];
    const siteCodeShort = targetChantier?.code_chantier.split('-')[1] || 'CHT';
    const brNum = `BR-2026-${siteCodeShort}-${String(receptionsChantier.length + 1).padStart(4, '0')}`;

    const isTotal = data.quantite_conforme >= bc.quantite_commandee;
    const statutBr = data.conformite_qualite === 'NON_CONFORME'
      ? 'REFUSE'
      : (data.conformite_qualite === 'RESERVES' ? 'AVEC_RESERVES' : 'RECEPTIONNE_CONFORME');

    const newBr: BonLivraisonReception = {
      id: `br-${Date.now()}`,
      numero_bl_fournisseur: data.numero_bl_fournisseur,
      numero_br_interne: brNum,
      bon_commande_id: bc.id,
      bon_commande_ref: bc.numero_bc,
      chantier_id: bc.chantier_destinataire_id,
      chantier_nom: bc.chantier_destinataire_nom,
      magasinier_id: currentUser?.id || 'user-magasinier',
      magasinier_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier du Chantier',
      fournisseur_nom: bc.fournisseur_nom,
      date_reception: todayStr,
      quantite_recue: data.quantite_recue,
      unite_mesure: bc.unite_mesure,
      quantite_conforme: data.quantite_conforme,
      quantite_rejetee: data.quantite_rejetee,
      conformite_qualite: data.conformite_qualite,
      motif_rejet_ou_reserves: data.motif_rejet_ou_reserves,
      numero_plaque_camion: data.numero_plaque_camion,
      nom_chauffeur: data.nom_chauffeur,
      visa_magasinier: true,
      statut: statutBr,
      created_at: nowIso
    };

    setReceptionsChantier(prev => [newBr, ...prev]);

    // Mettre à jour le Bon de Commande
    setBonsCommande(prev => prev.map(b => {
      if (b.id === bc.id) {
        return {
          ...b,
          statut: isTotal ? 'LIVRE_TOTAL' : 'LIVRE_PARTIEL'
        };
      }
      return b;
    }));

    // Mettre à jour la DA associée
    const da = demandesAchat.find(d => d.id === bc.demande_achat_id);
    if (da) {
      const nouveauStatutDa: StatutDemandeAchat = isTotal ? 'RECEPTIONNEE' : 'PARTIELLEMENT_LIVREE';
      const histEntry: DemandeAchatValidationHistorique = {
        id: `hist-da-${Date.now()}`,
        statut_precedent: da.statut,
        nouveau_statut: nouveauStatutDa,
        auteur_id: currentUser?.id || 'user-magasinier',
        auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier Chantier',
        auteur_role: 'Magasinier (Chantier)',
        date: nowIso,
        commentaire: `Réception effectuée au magasin du chantier ${bc.chantier_destinataire_nom} par le magasinier. BR: ${brNum}, BL Fournisseur: ${data.numero_bl_fournisseur}. Conforme: ${data.quantite_conforme} ${bc.unite_mesure}${data.motif_rejet_ou_reserves ? ` | Réserves: ${data.motif_rejet_ou_reserves}` : ''}. Camion: ${data.numero_plaque_camion || 'Non renseigné'}.`
      };

      setDemandesAchat(prev => prev.map(d => {
        if (d.id === da.id) {
          return {
            ...d,
            statut: nouveauStatutDa,
            historique_validations: [...d.historique_validations, histEntry],
            updated_at: nowIso
          };
        }
        return d;
      }));
    }

    // Mise à jour automatique du stock du magasin du chantier (si quantité conforme > 0)
    if (data.quantite_conforme > 0 && data.conformite_qualite !== 'NON_CONFORME') {
      const existingArt = articlesStock.find(
        a =>
          a.chantier_id === bc.chantier_destinataire_id &&
          a.designation.trim().toLowerCase() === bc.designation_marchandise.trim().toLowerCase()
      );
      const targetArticleId = existingArt?.id || `art-${Date.now()}`;

      if (existingArt) {
        setArticlesStock(prev =>
          prev.map(a =>
            a.id === existingArt.id
              ? {
                  ...a,
                  quantite_stock: Number((a.quantite_stock + data.quantite_conforme).toFixed(3)),
                  prix_unitaire_moyen_dzd: bc.prix_unitaire_ht_dzd || a.prix_unitaire_moyen_dzd,
                  updated_at: nowIso
                }
              : a
          )
        );
      } else {
        const newArt: ArticleStock = {
          id: targetArticleId,
          entreprise_id: targetChantier?.entreprise_id || 'ent-01',
          chantier_id: bc.chantier_destinataire_id,
          chantier_nom: bc.chantier_destinataire_nom,
          code_article: `MAT-${siteCodeShort}-${String(articlesStock.length + 1).padStart(3, '0')}`,
          designation: bc.designation_marchandise,
          famille: (da?.famille_article as ArticleStock['famille']) || 'MATERIAUX_GROS_OEUVRE',
          unite_mesure: (bc.unite_mesure as ArticleStock['unite_mesure']) || 'Unité',
          quantite_stock: data.quantite_conforme,
          seuil_alerte_minimum: Math.max(1, Math.round(data.quantite_conforme * 0.2)),
          prix_unitaire_moyen_dzd: bc.prix_unitaire_ht_dzd || 0,
          emplacement_magasin: 'Zone Réception Chantier',
          updated_at: nowIso
        };
        setArticlesStock(prev => [...prev, newArt]);
      }

      const newMvtEntree: MouvementStock = {
        id: `mvt-entree-${Date.now()}`,
        chantier_id: bc.chantier_destinataire_id,
        chantier_nom: bc.chantier_destinataire_nom,
        article_id: targetArticleId,
        article_designation: bc.designation_marchandise,
        type_mouvement: 'ENTREE_ACHAT',
        quantite: data.quantite_conforme,
        unite_mesure: bc.unite_mesure,
        reference_piece: brNum,
        beneficiaire_ou_provenance: `Fournisseur : ${bc.fournisseur_nom} (BC ${bc.numero_bc})`,
        date_mouvement: todayStr,
        auteur_id: currentUser?.id || 'user-magasinier',
        auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier du Chantier',
        created_at: nowIso
      };
      setMouvementsStock(prev => [newMvtEntree, ...prev]);
    }

    // Notifications automatiques
    const notifAppro: Notification = {
      id: `notif-br-app-${Date.now()}`,
      titre: `Marchandises réceptionnées au chantier : ${brNum}`,
      message: `${data.quantite_conforme} ${bc.unite_mesure} de "${bc.designation_marchandise}" réceptionnés avec succès au magasin du chantier "${bc.chantier_destinataire_nom}".`,
      type: data.conformite_qualite === 'CONFORME' ? 'INFO' : 'AVERTISSEMENT',
      module: 'APPROVISIONNEMENTS',
      chantier_id: bc.chantier_destinataire_id,
      chantier_nom: bc.chantier_destinataire_nom,
      destinataire_id: 'user-appro',
      lu: false,
      created_at: nowIso
    };

    const notifCt: Notification = {
      id: `notif-br-ct-${Date.now()}`,
      titre: `Matériaux livrés au magasin de votre chantier : ${bc.designation_marchandise}`,
      message: `Le magasinier vient de réceptionner ${data.quantite_conforme} ${bc.unite_mesure} (BL Fournisseur : ${data.numero_bl_fournisseur}). Vos équipes peuvent en disposer.`,
      type: 'INFO',
      module: 'APPROVISIONNEMENTS',
      chantier_id: bc.chantier_destinataire_id,
      chantier_nom: bc.chantier_destinataire_nom,
      destinataire_id: da?.demandeur_id || 'user-ct',
      lu: false,
      created_at: nowIso
    };

    pushNotifications([notifAppro, notifCt]);

    logOperation(
      'CREATION',
      'APPROVISIONNEMENTS',
      'appro_receptions_chantiers',
      newBr.id,
      `Réception au magasin du chantier ${bc.chantier_destinataire_nom} (BR ${brNum}, BL ${data.numero_bl_fournisseur}) : ${data.quantite_conforme} ${bc.unite_mesure} conformes. Camion: ${data.numero_plaque_camion || 'N/A'}.`,
      bc.chantier_destinataire_id
    );

    return {
      success: true,
      message: `Réception ${brNum} enregistrée au magasin du chantier avec succès.`,
      br: newBr
    };
  };

  const enregistrerFactureFournisseur = (data: {
    bon_commande_id: string;
    bon_reception_ref: string;
    numero_facture: string;
    date_facture: string;
    date_echeance: string;
    montant_ht_dzd: number;
    mode_paiement: 'VIREMENT_BANCAIRE' | 'CHEQUE_BANCAIRE' | 'TRAITE';
  }): { success: boolean; message: string; facture?: FactureFournisseur } => {
    const bc = bonsCommande.find(b => b.id === data.bon_commande_id);
    if (!bc) return { success: false, message: 'Bon de commande introuvable.' };

    const tva = Math.round(data.montant_ht_dzd * 0.19);
    const ttc = data.montant_ht_dzd + tva;
    const nowIso = new Date().toISOString();

    const newFacture: FactureFournisseur = {
      id: `fac-${Date.now()}`,
      numero_facture: data.numero_facture,
      bon_commande_id: bc.id,
      bon_commande_ref: bc.numero_bc,
      bon_reception_ref: data.bon_reception_ref,
      fournisseur_id: bc.fournisseur_id,
      fournisseur_nom: bc.fournisseur_nom,
      fournisseur_nif: bc.fournisseur_nif,
      chantier_id: bc.chantier_destinataire_id,
      chantier_nom: bc.chantier_destinataire_nom,
      date_facture: data.date_facture,
      date_echeance: data.date_echeance,
      montant_ht_dzd: data.montant_ht_dzd,
      montant_tva_dzd: tva,
      montant_ttc_dzd: ttc,
      statut_comptable: 'EN_ATTENTE_CONTROLE',
      mode_paiement: data.mode_paiement,
      created_at: nowIso
    };

    setFacturesFournisseurs(prev => [newFacture, ...prev]);

    logOperation(
      'CREATION',
      'COMPTABILITE',
      'appro_factures_fournisseurs',
      newFacture.id,
      `Enregistrement facture fournisseur ${data.numero_facture} (${newFacture.fournisseur_nom}, ${ttc} DZD TTC) pour le chantier ${bc.chantier_destinataire_nom}. Rapprochement 3-voies enclenché.`,
      bc.chantier_destinataire_id
    );

    return {
      success: true,
      message: `Facture fournisseur ${data.numero_facture} enregistrée. Rapprochement avec le bon de réception ${data.bon_reception_ref} et le bon de commande ${bc.numero_bc} prêt pour contrôle comptable.`,
      facture: newFacture
    };
  };

  const validerFactureCompta = (factureId: string, statut: 'BON_A_PAYER' | 'LITIGE' | 'PAYEE') => {
    setFacturesFournisseurs(prev => prev.map(f => {
      if (f.id === factureId) {
        return {
          ...f,
          statut_comptable: statut
        };
      }
      return f;
    }));

    logOperation(
      'MODIFICATION',
      'COMPTABILITE',
      'appro_factures_fournisseurs',
      factureId,
      `Mise à jour statut facture fournisseur vers "${statut}".`,
      undefined
    );
  };

  const addFournisseur = (data: Omit<Fournisseur, 'id' | 'created_at'>): Fournisseur => {
    const tempId = `fourn-${Date.now()}`;
    const newFourn: Fournisseur = {
      ...data,
      id: tempId,
      created_at: new Date().toISOString()
    };
    setFournisseurs(prev => [...prev, newFourn]);

    // Synchronisation en direct avec Supabase
    fetch('/api/approvisionnements/fournisseurs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFourn)
    })
    .then(res => res.json())
    .then(dbFourn => {
      if (dbFourn?.id) {
        setFournisseurs(prev => prev.map(f => f.id === tempId ? { ...f, ...dbFourn } : f));
      }
    })
    .catch(err => console.warn('[Supabase Sync Add Fournisseur Error]:', err));

    logOperation(
      'CREATION',
      'APPROVISIONNEMENTS',
      'fournisseurs',
      newFourn.id,
      `Création nouveau fournisseur agréé : ${newFourn.nom_fournisseur} (${newFourn.forme_juridique}, Wilaya: ${newFourn.wilaya})`
    );

    return newFourn;
  };

  const updateFournisseur = (id: string, updates: Partial<Fournisseur>) => {
    setFournisseurs(prev => prev.map(f => (f.id === id ? { ...f, ...updates } : f)));

    // Synchronisation en direct avec Supabase
    fetch('/api/approvisionnements/fournisseurs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates })
    }).catch(err => console.warn('[Supabase Sync Update Fournisseur Error]:', err));
    logOperation(
      'MODIFICATION',
      'APPROVISIONNEMENTS',
      'fournisseurs',
      id,
      `Mise à jour des coordonnées/conditions du fournisseur ${id}`
    );
  };

  // ==========================================
  // MODULE MAGASIN ET GESTION DES STOCKS
  // ==========================================

  const creerBonSortie = (data: {
    chantier_id: string;
    article_id: string;
    quantite: number;
    destination: string;
    beneficiaire: string;
    motif: string;
  }): { success: boolean; message: string; bs?: BonSortie } => {
    const article = articlesStock.find(a => a.id === data.article_id);
    if (!article) return { success: false, message: 'Article en stock introuvable.' };

    const targetChantier = allChantiers.find(c => c.id === data.chantier_id);
    if (!targetChantier) return { success: false, message: 'Chantier introuvable.' };

    if (article.quantite_stock < data.quantite) {
      return {
        success: false,
        message: `Stock insuffisant au magasin de "${targetChantier.nom_projet}". Stock actuel : ${article.quantite_stock} ${article.unite_mesure}, demandé : ${data.quantite} ${article.unite_mesure}.`
      };
    }

    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];
    const siteCodeShort = targetChantier.code_chantier.split('-')[1] || 'CHT';
    const numeroBs = `BS-2026-${siteCodeShort}-${String(bonsSortie.length + 1).padStart(4, '0')}`;

    const newBs: BonSortie = {
      id: `bs-${Date.now()}`,
      numero_bs: numeroBs,
      chantier_id: data.chantier_id,
      chantier_nom: targetChantier.nom_projet,
      date_emission: todayStr,
      article_id: article.id,
      designation_article: article.designation,
      quantite: data.quantite,
      unite_mesure: article.unite_mesure,
      destination: data.destination,
      beneficiaire: data.beneficiaire,
      motif: data.motif,
      statut_validation_ct: 'EN_ATTENTE',
      statut_confirmation_magasinier: 'EN_ATTENTE',
      created_at: nowIso
    };

    setBonsSortie(prev => [newBs, ...prev]);

    logOperation(
      'CREATION',
      'MAGASIN',
      'magasin_bons_sortie',
      newBs.id,
      `Émission du Bon de Sortie ${numeroBs} pour "${article.designation}" (${data.quantite} ${article.unite_mesure}) sur ${targetChantier.nom_projet}. En attente de validation du Conducteur de Travaux.`,
      data.chantier_id
    );

    return {
      success: true,
      message: `Bon de sortie ${numeroBs} créé avec succès et transmis au Conducteur de Travaux pour validation obligatoire.`,
      bs: newBs
    };
  };

  const validerBonSortieConducteur = (
    bsId: string,
    decision: 'VALIDE' | 'REFUSE',
    motifRefus?: string
  ): { success: boolean; message: string } => {
    const bs = bonsSortie.find(b => b.id === bsId);
    if (!bs) return { success: false, message: 'Bon de sortie introuvable.' };

    const nowIso = new Date().toISOString();

    setBonsSortie(prev => prev.map(b => {
      if (b.id === bsId) {
        return {
          ...b,
          statut_validation_ct: decision,
          conducteur_validateur_id: currentUser?.id || 'user-ct',
          conducteur_validateur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Conducteur de Travaux',
          date_validation_ct: nowIso,
          motif_refus_ct: decision === 'REFUSE' ? motifRefus : undefined
        };
      }
      return b;
    }));

    logOperation(
      'APPROBATION_TECHNIQUE',
      'MAGASIN',
      'magasin_bons_sortie',
      bsId,
      `Décision Conducteur de Travaux (${decision}) sur le Bon de Sortie ${bs.numero_bs} (${bs.chantier_nom}).${motifRefus ? ` Motif : ${motifRefus}` : ''}`,
      bs.chantier_id
    );

    return {
      success: true,
      message: decision === 'VALIDE'
        ? `Bon de sortie ${bs.numero_bs} validé par le Conducteur de Travaux. Transmis au Magasinier pour confirmation finale.`
        : `Bon de sortie ${bs.numero_bs} refusé.`
    };
  };

  const confirmerBonSortieMagasinier = (bsId: string): { success: boolean; message: string } => {
    const bs = bonsSortie.find(b => b.id === bsId);
    if (!bs) return { success: false, message: 'Bon de sortie introuvable.' };

    if (bs.statut_validation_ct !== 'VALIDE') {
      return { success: false, message: 'Impossible de confirmer : le bon de sortie n’a pas été validé par le Conducteur de Travaux.' };
    }

    const article = articlesStock.find(a => a.id === bs.article_id);
    if (!article) return { success: false, message: 'Article rattaché introuvable en stock.' };

    if (article.quantite_stock < bs.quantite) {
      return { success: false, message: 'Stock insuffisant pour finaliser la sortie magasin.' };
    }

    const nowIso = new Date().toISOString();

    setArticlesStock(prev => prev.map(a => {
      if (a.id === article.id) {
        return {
          ...a,
          quantite_stock: Number((a.quantite_stock - bs.quantite).toFixed(3)),
          updated_at: nowIso
        };
      }
      return a;
    }));

    setBonsSortie(prev => prev.map(b => {
      if (b.id === bsId) {
        return {
          ...b,
          statut_confirmation_magasinier: 'CONFIRME',
          magasinier_confirmateur_id: currentUser?.id || 'user-magasinier',
          magasinier_confirmateur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier du Chantier',
          date_confirmation_magasinier: nowIso
        };
      }
      return b;
    }));

    const newMvt: MouvementStock = {
      id: `mvt-${Date.now()}`,
      chantier_id: bs.chantier_id,
      chantier_nom: bs.chantier_nom,
      article_id: article.id,
      article_designation: article.designation,
      type_mouvement: 'SORTIE_CHANTIER',
      quantite: bs.quantite,
      unite_mesure: bs.unite_mesure,
      reference_piece: bs.numero_bs,
      beneficiaire_ou_provenance: `${bs.beneficiaire} (${bs.destination})`,
      date_mouvement: nowIso.split('T')[0],
      auteur_id: currentUser?.id || 'user-magasinier',
      auteur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier du Chantier',
      created_at: nowIso
    };

    setMouvementsStock(prev => [newMvt, ...prev]);

    logOperation(
      'VALIDATION_FINANCIERE',
      'MAGASIN',
      'magasin_mouvements',
      newMvt.id,
      `Confirmation de sortie magasin (BS ${bs.numero_bs}) : ${bs.quantite} ${bs.unite_mesure} de "${article.designation}" livrés à ${bs.beneficiaire}. Stock mis à jour.`,
      bs.chantier_id
    );

    return {
      success: true,
      message: `Sortie de stock confirmée par le magasinier. Stock mis à jour pour "${article.designation}". Mouvement verrouillé.`
    };
  };

  const creerTransfertInterChantier = (data: {
    chantier_source_id: string;
    chantier_cible_id: string;
    article_id: string;
    quantite: number;
    motif: string;
  }): { success: boolean; message: string } => {
    const sourceChantier = allChantiers.find(c => c.id === data.chantier_source_id);
    const cibleChantier = allChantiers.find(c => c.id === data.chantier_cible_id);
    const articleSource = articlesStock.find(a => a.id === data.article_id);

    if (!sourceChantier || !cibleChantier || !articleSource) {
      return { success: false, message: 'Chantiers ou article source invalides.' };
    }

    if (articleSource.quantite_stock < data.quantite) {
      return { success: false, message: 'Stock insuffisant sur le chantier source pour effectuer le transfert.' };
    }

    const nowIso = new Date().toISOString();
    const numeroTrf = `TRF-2026-${String(transfertsInterChantier.length + 1).padStart(4, '0')}`;

    const newTrf: TransfertInterChantier = {
      id: `trf-${Date.now()}`,
      numero_transfert: numeroTrf,
      chantier_source_id: sourceChantier.id,
      chantier_source_nom: sourceChantier.nom_projet,
      chantier_cible_id: cibleChantier.id,
      chantier_cible_nom: cibleChantier.nom_projet,
      article_designation: articleSource.designation,
      quantite: data.quantite,
      unite_mesure: articleSource.unite_mesure,
      motif: data.motif,
      statut: 'RECEPTIONNE',
      demandeur_id: currentUser?.id || 'user-ct',
      demandeur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Conducteur de Travaux',
      created_at: nowIso
    };

    setArticlesStock(prev => prev.map(a => {
      if (a.id === articleSource.id) {
        return { ...a, quantite_stock: Number((a.quantite_stock - data.quantite).toFixed(3)) };
      }
      return a;
    }));

    setArticlesStock(prev => {
      const existingCible = prev.find(a => a.chantier_id === cibleChantier.id && a.code_article === articleSource.code_article);
      if (existingCible) {
        return prev.map(a => a.id === existingCible.id ? { ...a, quantite_stock: Number((a.quantite_stock + data.quantite).toFixed(3)) } : a);
      } else {
        const newArt: ArticleStock = {
          ...articleSource,
          id: `art-${Date.now()}`,
          chantier_id: cibleChantier.id,
          chantier_nom: cibleChantier.nom_projet,
          quantite_stock: data.quantite,
          updated_at: nowIso
        };
        return [...prev, newArt];
      }
    });

    setTransfertsInterChantier(prev => [newTrf, ...prev]);

    // Notification systématique : Direction Générale pour validation, Approvisionnements & Magasin pour information
    notifierDemandeChantier({
      titre: `Transfert de stock inter-chantier : ${numeroTrf}`,
      message: `Demande de transfert de ${data.quantite} ${articleSource.unite_mesure} de "${articleSource.designation}" depuis "${sourceChantier.nom_projet}" vers "${cibleChantier.nom_projet}". Motif: ${data.motif}.`,
      module: 'MAGASIN',
      chantierId: sourceChantier.id,
      chantierNom: sourceChantier.nom_projet,
      entiteType: 'TRANSFERT_STOCK',
      entiteId: newTrf.id,
      lienAction: '/magasin',
      servicesCentraux: [
        { id: 'user-appro', role: 'RESPONSABLE_APPROVISIONNEMENTS', nom: 'Yacine Bouzid (Approvisionnements)' },
        { id: 'user-magasinier', role: 'MAGASINIER', nom: 'Rabah Ghezzal (Magasin Central)' }
      ]
    });

    logOperation(
      'CREATION',
      'MAGASIN',
      'magasin_transferts',
      newTrf.id,
      `Transfert inter-chantier ${numeroTrf} : ${data.quantite} ${articleSource.unite_mesure} de "${articleSource.designation}" transférés de ${sourceChantier.nom_projet} vers ${cibleChantier.nom_projet}.`,
      sourceChantier.id
    );

    return {
      success: true,
      message: `Transfert inter-chantier ${numeroTrf} exécuté avec succès. Les stocks des deux magasins ont été mis à jour de manière indépendante.`
    };
  };

  const enregistrerInventaire = (data: {
    chantier_id: string;
    lignes: { article_id: string; stock_physique: number; observation?: string }[];
  }): { success: boolean; message: string } => {
    const targetChantier = allChantiers.find(c => c.id === data.chantier_id);
    if (!targetChantier) return { success: false, message: 'Chantier introuvable.' };

    const nowIso = new Date().toISOString();
    const siteCodeShort = targetChantier.code_chantier.split('-')[1] || 'CHT';
    const numeroInv = `INV-2026-${siteCodeShort}-${String(inventairesMagasin.length + 1).padStart(2, '0')}`;

    const lignesInventaire = data.lignes.map(l => {
      const art = articlesStock.find(a => a.id === l.article_id);
      const theo = art ? art.quantite_stock : 0;
      const ecart = l.stock_physique - theo;
      return {
        article_id: l.article_id,
        code_article: art?.code_article || 'REF',
        designation: art?.designation || 'Article',
        stock_theorique: theo,
        stock_physique: l.stock_physique,
        ecart,
        observation: l.observation
      };
    });

    const newInv: InventaireMagasin = {
      id: `inv-${Date.now()}`,
      numero_inventaire: numeroInv,
      chantier_id: data.chantier_id,
      chantier_nom: targetChantier.nom_projet,
      date_inventaire: nowIso.split('T')[0],
      magasinier_id: currentUser?.id || 'user-magasinier',
      magasinier_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier du Chantier',
      lignes: lignesInventaire,
      statut: 'VALIDE_ET_CLOTURE',
      created_at: nowIso
    };

    setArticlesStock(prev => prev.map(a => {
      const matchLigne = lignesInventaire.find(l => l.article_id === a.id);
      if (matchLigne && a.chantier_id === data.chantier_id) {
        return {
          ...a,
          quantite_stock: matchLigne.stock_physique,
          updated_at: nowIso
        };
      }
      return a;
    }));

    setInventairesMagasin(prev => [newInv, ...prev]);

    logOperation(
      'VALIDATION_FINANCIERE',
      'MAGASIN',
      'magasin_inventaires',
      newInv.id,
      `Clôture d'inventaire physique ${numeroInv} pour le magasin du chantier ${targetChantier.nom_projet}. ${lignesInventaire.length} articles comptés.`,
      data.chantier_id
    );

    return {
      success: true,
      message: `Inventaire physique ${numeroInv} enregistré, validé et clôturé. Les stocks du magasin ont été ajustés.`
    };
  };

  const ajouterArticleStock = (data: Omit<ArticleStock, 'id' | 'updated_at'>): ArticleStock => {
    const newArt: ArticleStock = {
      ...data,
      id: `art-${Date.now()}`,
      updated_at: new Date().toISOString()
    };
    setArticlesStock(prev => [...prev, newArt]);

    logOperation(
      'CREATION',
      'MAGASIN',
      'magasin_articles',
      newArt.id,
      `Création article en stock : ${newArt.designation} (${newArt.quantite_stock} ${newArt.unite_mesure}) sur ${newArt.chantier_nom}`,
      newArt.chantier_id
    );

    return newArt;
  };

  const canManageOutillage = () => {
    const r = currentUser?.role_id;
    return (
      isUserAdmin(currentUser) ||
      r === 'role-magasinier' ||
      r === '2da437dc-9991-c1fb-90d4-03b657ed3843'
    );
  };

  const ajouterOutillage = (
    data: Omit<OutillageMagasin, 'id' | 'quantite_disponible' | 'prets_actifs' | 'updated_at'>
  ): { success: boolean; message: string; outil?: OutillageMagasin } => {
    if (!canManageOutillage()) {
      return { success: false, message: 'Seul le Magasinier (ou l’Administrateur) peut gérer les outillages.' };
    }
    const newOutil: OutillageMagasin = {
      ...data,
      id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      quantite_disponible: data.etat === 'HORS_SERVICE' ? 0 : data.quantite_totale,
      prets_actifs: [],
      updated_at: new Date().toISOString()
    };
    setOutillagesMagasin(prev => [newOutil, ...prev]);
    logOperation('CREATION', 'MAGASIN', 'outillages_magasin', newOutil.id, `Ajout outillage ${newOutil.code_outil} - ${newOutil.designation} (Qté: ${newOutil.quantite_totale})`, newOutil.chantier_id);
    return { success: true, message: `Outillage "${newOutil.designation}" ajouté au magasin.`, outil: newOutil };
  };

  const preterOutillage = (
    outillageId: string,
    beneficiaireNom: string,
    quantite: number,
    dateRetourPrevue?: string,
    observations?: string
  ): { success: boolean; message: string } => {
    if (!canManageOutillage()) {
      return { success: false, message: 'Seul le Magasinier (ou l’Administrateur) peut prêter un outillage.' };
    }
    const outil = outillagesMagasin.find(o => o.id === outillageId);
    if (!outil) return { success: false, message: 'Outillage introuvable.' };
    if (quantite <= 0 || quantite > outil.quantite_disponible) {
      return { success: false, message: `Quantité disponible insuffisante (${outil.quantite_disponible} disponible).` };
    }
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const heureStr = now.toTimeString().slice(0, 5);
    const pret = {
      id: `pret-${Date.now()}`,
      beneficiaire_nom: beneficiaireNom.trim(),
      quantite,
      date_sortie: dateStr,
      heure_sortie: heureStr,
      date_retour_prevue: dateRetourPrevue || dateStr,
      observations: observations?.trim() || undefined
    };
    setOutillagesMagasin(prev =>
      prev.map(o =>
        o.id === outillageId
          ? {
              ...o,
              quantite_disponible: o.quantite_disponible - quantite,
              prets_actifs: [pret, ...o.prets_actifs],
              updated_at: now.toISOString()
            }
          : o
      )
    );
    const mvtSortie: MouvementOutillageJournalier = {
      id: `mvt-out-${Date.now()}`,
      chantier_id: outil.chantier_id,
      outillage_id: outil.id,
      code_outil: outil.code_outil,
      designation: outil.designation,
      type_mouvement: 'SORTIE',
      quantite,
      beneficiaire_nom: beneficiaireNom.trim(),
      date: dateStr,
      heure: heureStr,
      etat_outil: outil.etat,
      operateur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier',
      observations: observations?.trim() || undefined
    };
    setMouvementsOutillage(prev => [mvtSortie, ...prev]);
    logOperation('MODIFICATION', 'MAGASIN', 'outillages_magasin', outillageId, `Sortie outillage ${outil.designation} (${quantite}) à ${beneficiaireNom} à ${heureStr}`, outil.chantier_id);
    return { success: true, message: `Sortie enregistrée (${heureStr}) : ${quantite} × ${outil.designation} → ${beneficiaireNom}.` };
  };

  const retournerOutillage = (
    outillageId: string,
    pretId: string,
    etatRetour: OutillageEtat
  ): { success: boolean; message: string } => {
    if (!canManageOutillage()) {
      return { success: false, message: 'Seul le Magasinier (ou l’Administrateur) peut enregistrer le retour d’un outillage.' };
    }
    const outil = outillagesMagasin.find(o => o.id === outillageId);
    if (!outil) return { success: false, message: 'Outillage introuvable.' };
    const pret = outil.prets_actifs.find(p => p.id === pretId);
    if (!pret) return { success: false, message: 'Prêt introuvable.' };

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const heureStr = now.toTimeString().slice(0, 5);
    const newDispo = etatRetour === 'HORS_SERVICE' ? outil.quantite_disponible : outil.quantite_disponible + pret.quantite;
    setOutillagesMagasin(prev =>
      prev.map(o =>
        o.id === outillageId
          ? {
              ...o,
              quantite_disponible: Math.min(o.quantite_totale, newDispo),
              etat: etatRetour,
              prets_actifs: o.prets_actifs.filter(p => p.id !== pretId),
              updated_at: now.toISOString()
            }
          : o
      )
    );
    const mvtEntree: MouvementOutillageJournalier = {
      id: `mvt-out-${Date.now()}`,
      chantier_id: outil.chantier_id,
      outillage_id: outil.id,
      code_outil: outil.code_outil,
      designation: outil.designation,
      type_mouvement: 'ENTREE',
      quantite: pret.quantite,
      beneficiaire_nom: pret.beneficiaire_nom,
      date: dateStr,
      heure: heureStr,
      etat_outil: etatRetour,
      operateur_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Magasinier'
    };
    setMouvementsOutillage(prev => [mvtEntree, ...prev]);
    logOperation('MODIFICATION', 'MAGASIN', 'outillages_magasin', outillageId, `Entrée/retour outillage ${outil.designation} (${pret.quantite}) par ${pret.beneficiaire_nom} à ${heureStr} -> ${etatRetour}`, outil.chantier_id);
    return { success: true, message: `Entrée enregistrée (${heureStr}) : ${pret.quantite} × ${outil.designation}, état: ${etatRetour}.` };
  };

  const supprimerOutillage = (outillageId: string): { success: boolean; message: string } => {
    if (!canManageOutillage()) {
      return { success: false, message: 'Seul le Magasinier (ou l’Administrateur) peut supprimer un outillage.' };
    }
    const outil = outillagesMagasin.find(o => o.id === outillageId);
    if (!outil) return { success: false, message: 'Outillage introuvable.' };
    setOutillagesMagasin(prev => prev.filter(o => o.id !== outillageId));
    logOperation('SUPPRESSION', 'MAGASIN', 'outillages_magasin', outillageId, `Suppression outillage ${outil.designation}`, outil.chantier_id);
    return { success: true, message: `Outillage "${outil.designation}" supprimé.` };
  };

  // ==========================================
  // MODULE MATÉRIEL ET PARC AUTOMOBILE
  // ==========================================

  const ajouterVehicule = (data: Omit<Vehicule, 'id' | 'created_at'>): Vehicule => {
    const newVeh: Vehicule = {
      ...data,
      id: `veh-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    setVehicules(prev => [...prev, newVeh]);
    logOperation('CREATION', 'MATERIEL', 'vehicules', newVeh.id, `Ajout véhicule/engin : ${newVeh.marque} ${newVeh.modele} (${newVeh.num_interne})`);
    return newVeh;
  };

  const modifierVehicule = (id: string, updates: Partial<Vehicule>): Vehicule | null => {
    let updatedVeh: Vehicule | null = null;
    setVehicules(prev => prev.map(v => {
      if (v.id === id) {
        updatedVeh = { ...v, ...updates };
        return updatedVeh;
      }
      return v;
    }));
    if (updatedVeh) {
      logOperation('MODIFICATION', 'MATERIEL', 'vehicules', id, `Mise à jour véhicule/engin ${(updatedVeh as Vehicule).num_interne}`);
    }
    return updatedVeh;
  };

  const supprimerVehicule = (id: string): boolean => {
    const v = vehicules.find(item => item.id === id);
    if (!v) return false;
    setVehicules(prev => prev.filter(item => item.id !== id));
    logOperation('SUPPRESSION', 'MATERIEL', 'vehicules', id, `Suppression matériel ${v.num_interne} (${v.marque} ${v.modele})`);
    return true;
  };

  const affecterVehiculeChantier = (
    vehiculeId: string, 
    chantierId: string, 
    chantierNom: string, 
    conducteurNom: string, 
    motif?: string, 
    bonTransfertRef?: string
  ): Vehicule | null => {
    const v = vehicules.find(item => item.id === vehiculeId);
    if (!v) return null;

    const nouvelleAffectation = {
      id: `aff-${Date.now()}`,
      chantier_id: chantierId,
      chantier_nom: chantierNom,
      conducteur_nom: conducteurNom,
      date_debut: new Date().toISOString().split('T')[0],
      motif: motif || 'Nouvelle affectation opérationnelle',
      bon_transfert_ref: bonTransfertRef || `BT-${Date.now().toString().slice(-4)}`
    };

    // Clôturer l'ancienne affectation si existante
    const historique = (v.historique_affectations || []).map(aff => {
      if (!aff.date_fin) {
        return { ...aff, date_fin: new Date().toISOString().split('T')[0] };
      }
      return aff;
    });

    const updated: Vehicule = {
      ...v,
      chantier_id: chantierId,
      conducteur_nom: conducteurNom,
      statut: 'ACTIF',
      historique_affectations: [nouvelleAffectation, ...historique]
    };

    setVehicules(prev => prev.map(item => item.id === vehiculeId ? updated : item));

    // Notification systématique : Direction Générale pour validation, Parc Matériel pour information
    const vehiculeNom = `${v.marque} ${v.modele}`;
    notifierDemandeChantier({
      titre: `Mouvement de matériel : ${v.num_interne} - ${vehiculeNom}`,
      message: `Affectation et transfert de l'engin ${v.num_interne} (${vehiculeNom}) vers le chantier "${chantierNom}". Conducteur désigné : ${conducteurNom}. Motif : ${motif || 'Nécessité de chantier'}.`,
      module: 'MATERIEL',
      chantierId: chantierId,
      chantierNom: chantierNom,
      entiteType: 'MATERIEL',
      entiteId: v.id,
      lienAction: '/materiel',
      servicesCentraux: [
        { id: 'user-materiel', role: 'RESPONSABLE_MATERIEL', nom: 'Samir Taleb (Gestion du Parc Matériel)' }
      ]
    });

    logOperation('TRANSFERT_MATERIEL', 'MATERIEL', 'vehicules', vehiculeId, `Déplacement du matériel ${v.num_interne} vers chantier ${chantierNom} (Chauffeur: ${conducteurNom})`);
    return updated;
  };

  const mettreAJourCompteur = (
    vehiculeId: string, 
    nouveauKm?: number, 
    nouvellesHeures?: number
  ): Vehicule | null => {
    let updatedVeh: Vehicule | null = null;
    setVehicules(prev => prev.map(v => {
      if (v.id === vehiculeId) {
        updatedVeh = {
          ...v,
          kilometrage: nouveauKm !== undefined ? nouveauKm : v.kilometrage,
          heures_fonctionnement: nouvellesHeures !== undefined ? nouvellesHeures : v.heures_fonctionnement
        };
        return updatedVeh;
      }
      return v;
    }));
    if (updatedVeh) {
      logOperation('MODIFICATION', 'MATERIEL', 'vehicules', vehiculeId, `Relevé compteur pour ${(updatedVeh as Vehicule).num_interne} : Km=${nouveauKm ?? 'N/A'}, Heures=${nouvellesHeures ?? 'N/A'}`);
    }
    return updatedVeh;
  };

  const enregistrerEntretien = (data: Omit<Entretien, 'id' | 'created_at'>): Entretien => {
    const newEnt: Entretien = {
      ...data,
      id: `ent-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    setEntretiens(prev => [newEnt, ...prev]);

    // Si c'est une vidange ou contrôle, recalculer les prochaines échéances sur le véhicule
    setVehicules(prev => prev.map(v => {
      if (v.id === data.vehicule_id) {
        const maj: Partial<Vehicule> = {};
        if (data.type === 'VIDANGE') {
          maj.vidange_derniere_date = data.date;
          maj.vidange_dernier_km = data.kilometrage_entretien;
          maj.vidange_dernieres_heures = data.heures_entretien;
          // Prochaine date + 6 mois
          const nextDate = new Date(data.date);
          nextDate.setMonth(nextDate.getMonth() + 6);
          maj.date_prochaine_vidange = nextDate.toISOString().split('T')[0];
          if (v.vidange_intervalle_km) {
            maj.km_prochaine_vidange = data.kilometrage_entretien + v.vidange_intervalle_km;
          }
          if (v.vidange_intervalle_heures) {
            maj.heures_prochaine_vidange = data.heures_entretien + v.vidange_intervalle_heures;
          }
        } else if (data.type === 'CONTROLE_TECHNIQUE') {
          maj.ct_date_dernier = data.date;
          const nextCT = new Date(data.date);
          nextCT.setFullYear(nextCT.getFullYear() + 1);
          maj.date_prochain_controle_technique = nextCT.toISOString().split('T')[0];
          maj.ct_statut = 'VALIDE';
        } else if (data.type === 'REPARATION' || data.type === 'PANNE') {
          maj.statut = data.statut_operation === 'EFFECTUE' ? 'ACTIF' : 'EN_REPARATION';
        }
        return { ...v, ...maj };
      }
      return v;
    }));

    logOperation('CREATION', 'MATERIEL', 'entretiens', newEnt.id, `Entretien ${data.type} pour véhicule ${data.vehicule_nom || data.vehicule_id} (Coût: ${data.cout} DZD)`);
    return newEnt;
  };

  const declarerPanne = (
    vehiculeId: string, 
    description: string, 
    gravite: 'FAIBLE' | 'MOYENNE' | 'CRITIQUE' | 'IMMOBILISATION' = 'CRITIQUE',
    garageNom?: string,
    coutEstime?: number
  ): Entretien => {
    const veh = vehicules.find(v => v.id === vehiculeId);
    const newEnt: Entretien = {
      id: `ent-${Date.now()}`,
      vehicule_id: vehiculeId,
      vehicule_nom: veh ? `${veh.marque} ${veh.modele}` : 'Véhicule',
      type: 'PANNE',
      nature: 'CURATIF',
      gravite,
      statut_operation: 'EN_COURS',
      description,
      date: new Date().toISOString().split('T')[0],
      kilometrage_entretien: veh?.kilometrage || 0,
      heures_entretien: veh?.heures_fonctionnement || 0,
      cout: coutEstime || 0,
      prestataire: garageNom ? 'GARAGE_EXTERNE' : 'ATELIER_INTERNE',
      garage_nom: garageNom,
      created_at: new Date().toISOString()
    };

    setEntretiens(prev => [newEnt, ...prev]);

    // Passer le véhicule en panne
    setVehicules(prev => prev.map(v => {
      if (v.id === vehiculeId) {
        return { ...v, statut: 'EN_PANNE' };
      }
      return v;
    }));

    logOperation('CREATION', 'MATERIEL', 'entretiens', newEnt.id, `Déclaration de panne ${gravite} sur ${veh?.num_interne} : ${description}`);
    return newEnt;
  };

  const renouvelerAssurance = (
    vehiculeId: string, 
    nouvelleCompagnie: string, 
    nouvellePolice: string, 
    dateDebut: string, 
    dateFin: string, 
    coutDzd: number, 
    quittanceRef?: string
  ): Vehicule | null => {
    let updatedVeh: Vehicule | null = null;
    const v = vehicules.find(item => item.id === vehiculeId);
    if (!v) return null;

    updatedVeh = {
      ...v,
      assurance_compagnie: nouvelleCompagnie,
      assurance_police: nouvellePolice,
      assurance_date_debut: dateDebut,
      date_fin_assurance: dateFin,
      assurance_cout_dzd: coutDzd
    };

    setVehicules(prev => prev.map(item => item.id === vehiculeId ? (updatedVeh as Vehicule) : item));

    // Enregistrer automatiquement l'opération dans le journal des entretiens & dépenses
    const newEnt: Entretien = {
      id: `ent-ass-${Date.now()}`,
      vehicule_id: vehiculeId,
      vehicule_nom: `${v.marque} ${v.modele}`,
      type: 'ASSURANCE',
      nature: 'PREVENTIF',
      gravite: 'FAIBLE',
      statut_operation: 'EFFECTUE',
      description: `Renouvellement police d'assurance ${nouvelleCompagnie} (N° ${nouvellePolice}). Validité du ${dateDebut} au ${dateFin}.`,
      date: dateDebut,
      kilometrage_entretien: v.kilometrage || 0,
      heures_entretien: v.heures_fonctionnement || 0,
      cout: coutDzd,
      facture_ref: quittanceRef || `QUIT-ASS-${Date.now().toString().slice(-4)}`,
      garage_nom: nouvelleCompagnie,
      created_at: new Date().toISOString()
    };
    setEntretiens(prev => [newEnt, ...prev]);

    logOperation('MODIFICATION', 'MATERIEL', 'vehicules', vehiculeId, `Renouvellement assurance pour ${v.num_interne} : ${nouvelleCompagnie} (${nouvellePolice}), Échéance: ${dateFin}, Prime: ${coutDzd} DZD`);
    return updatedVeh;
  };

  const gererPieceRemplacable = (data: Omit<PieceRemplacable, 'id' | 'created_at'>): PieceRemplacable => {
    const newPce: PieceRemplacable = {
      ...data,
      id: `pce-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: new Date().toISOString()
    };
    setPiecesRemplacables(prev => [newPce, ...prev]);
    logOperation('CREATION', 'MATERIEL', 'pieces_remplacables', newPce.id, `Suivi composant ${data.type} (${data.designation}) pour véhicule ${data.vehicule_id}`);
    return newPce;
  };

  const modifierEtatPieceRemplacable = (pieceId: string, etat: PieceRemplacable['etat']) => {
    setPiecesRemplacables(prev => prev.map(p => (p.id === pieceId ? { ...p, etat } : p)));
    logOperation('MODIFICATION', 'MATERIEL', 'pieces_remplacables', pieceId, `Mise à jour état composant -> ${etat}`);
  };

  const supprimerPieceRemplacable = (pieceId: string) => {
    setPiecesRemplacables(prev => prev.filter(p => p.id !== pieceId));
    logOperation('SUPPRESSION', 'MATERIEL', 'pieces_remplacables', pieceId, `Suppression composant ${pieceId}`);
  };

  const permuterPneus = (
    vehiculeId: string, 
    pieceId1: string, 
    pieceId2: string, 
    km: number, 
    motif: string, 
    operateur: string
  ): boolean => {
    const p1 = piecesRemplacables.find(p => p.id === pieceId1);
    const p2 = piecesRemplacables.find(p => p.id === pieceId2);
    if (!p1 || !p2) return false;

    const pos1 = p1.position;
    const pos2 = p2.position;
    const dateNow = new Date().toISOString().split('T')[0];

    const hist1: HistoriquePermutationPneu = {
      id: `perm-${Date.now()}-1`,
      date: dateNow,
      ancienne_position: pos1,
      nouvelle_position: pos2,
      kilometrage: km,
      motif,
      operateur
    };

    const hist2: HistoriquePermutationPneu = {
      id: `perm-${Date.now()}-2`,
      date: dateNow,
      ancienne_position: pos2,
      nouvelle_position: pos1,
      kilometrage: km,
      motif,
      operateur
    };

    setPiecesRemplacables(prev => prev.map(p => {
      if (p.id === pieceId1) {
        return {
          ...p,
          position: pos2,
          historique_permutations: [hist1, ...(p.historique_permutations || [])]
        };
      }
      if (p.id === pieceId2) {
        return {
          ...p,
          position: pos1,
          historique_permutations: [hist2, ...(p.historique_permutations || [])]
        };
      }
      return p;
    }));

    logOperation('MODIFICATION', 'MATERIEL', 'pieces_remplacables', pieceId1, `Permutation croisée de pneus entre position ${pos1} et ${pos2} sur véhicule ${vehiculeId}`);
    return true;
  };

  const remplacerPieceRemplacable = (
    pieceId: string, 
    nouvellePiece: Omit<PieceRemplacable, 'id' | 'created_at'>, 
    motif: string, 
    note?: string
  ): PieceRemplacable | null => {
    const ancienne = piecesRemplacables.find(p => p.id === pieceId);
    if (!ancienne) return null;

    const dateNow = new Date().toISOString().split('T')[0];

    // Marquer l'ancienne pièce comme REMPLACE
    const histRemp: HistoriqueRemplacementPiece = {
      id: `remp-${Date.now()}`,
      date: dateNow,
      ancien_numero_serie: ancienne.numero_serie,
      kilometrage: nouvellePiece.kilometrage_installation,
      motif,
      note,
      cout_dzd: nouvellePiece.cout_achat_dzd
    };

    const nouvelle: PieceRemplacable = {
      ...nouvellePiece,
      id: `pce-${Date.now()}`,
      historique_remplacements: [histRemp, ...(ancienne.historique_remplacements || [])],
      created_at: new Date().toISOString()
    };

    setPiecesRemplacables(prev => [
      nouvelle,
      ...prev.map(p => p.id === pieceId ? { ...p, etat: 'REMPLACE' as const } : p)
    ]);

    logOperation('MODIFICATION', 'MATERIEL', 'pieces_remplacables', pieceId, `Remplacement du composant ${ancienne.designation} (${ancienne.numero_serie}) par ${nouvelle.numero_serie}. Motif: ${motif}`);
    return nouvelle;
  };

  // Comptabilité & Fiscalité
  const isPeriodeCloturee = (dateStr: string): boolean => {
    if (!dateStr) return false;
    const key = dateStr.slice(0, 7); // "YYYY-MM"
    const found = cloturesComptables.find(c => c.periode_cle === key);
    return found ? found.statut === 'CLOTUREE' : false;
  };

  const executerClotureMensuelle = (
    annee: number,
    mois: number,
    observations?: string
  ): { success: boolean; message: string; cloture?: ClotureComptableMensuelle } => {
    const moisPadded = String(mois).padStart(2, '0');
    const periodeKey = `${annee}-${moisPadded}`;

    const existing = cloturesComptables.find(c => c.periode_cle === periodeKey);
    if (existing && existing.statut === 'CLOTUREE') {
      return {
        success: false,
        message: `La période comptable ${moisPadded}/${annee} est déjà clôturée et verrouillée.`
      };
    }

    const generatedEcritures: EcritureComptable[] = [];

    // 1. Module Ventes VEFA -> Ecritures Ventes (Debit 411000, Credit 701000 & 445700)
    facturesClients
      .filter(f => f.date_facture.startsWith(periodeKey))
      .forEach(f => {
        generatedEcritures.push({
          id: `ecr-v-${f.id}-1`,
          piece_ref: f.numero_facture,
          date: f.date_facture,
          journal_code: 'J-VENTES',
          journal_libelle: 'Journal Ventes VEFA',
          compte_num: '411000',
          compte_libelle: 'Clients - Appels de fonds VEFA',
          libelle: `Appel de fond VEFA - ${f.client_nom}`,
          debit_dzd: f.montant_ttc_dzd,
          credit_dzd: 0,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom
        });
        generatedEcritures.push({
          id: `ecr-v-${f.id}-2`,
          piece_ref: f.numero_facture,
          date: f.date_facture,
          journal_code: 'J-VENTES',
          journal_libelle: 'Journal Ventes VEFA',
          compte_num: '701000',
          compte_libelle: 'Ventes d’immeubles bâtis (VEFA HT)',
          libelle: `Chiffre d’affaires VEFA HT`,
          debit_dzd: 0,
          credit_dzd: f.montant_ht_dzd,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom
        });
        if (f.montant_tva_dzd > 0) {
          generatedEcritures.push({
            id: `ecr-v-${f.id}-3`,
            piece_ref: f.numero_facture,
            date: f.date_facture,
            journal_code: 'J-VENTES',
            journal_libelle: 'Journal Ventes VEFA',
            compte_num: '445700',
            compte_libelle: 'TVA Collectée 19%',
            libelle: `TVA collectée sur VEFA`,
            debit_dzd: 0,
            credit_dzd: f.montant_tva_dzd,
            chantier_id: f.chantier_id,
            chantier_nom: f.chantier_nom
          });
        }
      });

    // 2. Module Achats & Fournisseurs -> Ecritures Achats (Debit 601000 & 445600, Credit 401000 & 404000)
    facturesFournisseurs
      .filter(f => f.date_facture.startsWith(periodeKey))
      .forEach(f => {
        const retenueGarantie = Math.round(f.montant_ht_dzd * 0.05);
        const netFournisseur = f.montant_ttc_dzd - retenueGarantie;

        generatedEcritures.push({
          id: `ecr-a-${f.id}-1`,
          piece_ref: f.numero_facture,
          date: f.date_facture,
          journal_code: 'J-ACHATS',
          journal_libelle: 'Journal Achats & Sous-traitance',
          compte_num: '601000',
          compte_libelle: 'Achats de matières premières & fournitures BTPH',
          libelle: `Achat HT - ${f.fournisseur_nom}`,
          debit_dzd: f.montant_ht_dzd,
          credit_dzd: 0,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom
        });

        if (f.montant_tva_dzd > 0) {
          generatedEcritures.push({
            id: `ecr-a-${f.id}-2`,
            piece_ref: f.numero_facture,
            date: f.date_facture,
            journal_code: 'J-ACHATS',
            journal_libelle: 'Journal Achats & Sous-traitance',
            compte_num: '445600',
            compte_libelle: 'TVA Déductible 19%',
            libelle: `TVA déductible sur achat BTPH`,
            debit_dzd: f.montant_tva_dzd,
            credit_dzd: 0,
            chantier_id: f.chantier_id,
            chantier_nom: f.chantier_nom
          });
        }

        generatedEcritures.push({
          id: `ecr-a-${f.id}-3`,
          piece_ref: f.numero_facture,
          date: f.date_facture,
          journal_code: 'J-ACHATS',
          journal_libelle: 'Journal Achats & Sous-traitance',
          compte_num: '401000',
          compte_libelle: 'Fournisseurs d’investissements et stocks',
          libelle: `Net à payer Fournisseur ${f.fournisseur_nom}`,
          debit_dzd: 0,
          credit_dzd: netFournisseur,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom
        });

        if (retenueGarantie > 0) {
          generatedEcritures.push({
            id: `ecr-a-${f.id}-4`,
            piece_ref: f.numero_facture,
            date: f.date_facture,
            journal_code: 'J-ACHATS',
            journal_libelle: 'Journal Achats & Sous-traitance',
            compte_num: '404000',
            compte_libelle: 'Fournisseurs - Retenues de garantie (5% BTPH)',
            libelle: `Retenue de garantie 5% conservée`,
            debit_dzd: 0,
            credit_dzd: retenueGarantie,
            chantier_id: f.chantier_id,
            chantier_nom: f.chantier_nom
          });
        }
      });

    // 3. Transactions Financières -> Journal Trésorerie
    transactions
      .filter(t => t.date.startsWith(periodeKey))
      .forEach(t => {
        const pieceRef = t.reference_paiement || `TR-${t.id.slice(-6)}`;
        if (t.type === 'RECETTE') {
          generatedEcritures.push({
            id: `ecr-t-${t.id}-1`,
            piece_ref: pieceRef,
            date: t.date,
            journal_code: 'J-TRESO',
            journal_libelle: 'Journal Trésorerie & Banque',
            compte_num: '512000',
            compte_libelle: 'Banques & Comptes Séquestres VEFA',
            libelle: `Encaissement : ${t.libelle}`,
            debit_dzd: t.montant_dzd,
            credit_dzd: 0,
            chantier_id: t.chantier_id,
            chantier_nom: t.chantier_nom
          });
          generatedEcritures.push({
            id: `ecr-t-${t.id}-2`,
            piece_ref: pieceRef,
            date: t.date,
            journal_code: 'J-TRESO',
            journal_libelle: 'Journal Trésorerie & Banque',
            compte_num: t.categorie === 'VENTE_VEFA' ? '411000' : '758000',
            compte_libelle: t.categorie === 'VENTE_VEFA' ? 'Clients VEFA (Règlement)' : 'Produits divers',
            libelle: `Contrepartie encaissement`,
            debit_dzd: 0,
            credit_dzd: t.montant_dzd,
            chantier_id: t.chantier_id,
            chantier_nom: t.chantier_nom
          });
        } else {
          const compteDepense = t.categorie === 'SALAIRES' ? '641000' : (t.categorie === 'IMPOTS' ? '447000' : '401000');
          const compteLibelle = t.categorie === 'SALAIRES' ? 'Rémunérations du personnel' : (t.categorie === 'IMPOTS' ? 'Impôts et taxes exigibles' : 'Fournisseurs (Règlement)');

          generatedEcritures.push({
            id: `ecr-t-${t.id}-1`,
            piece_ref: pieceRef,
            date: t.date,
            journal_code: 'J-TRESO',
            journal_libelle: 'Journal Trésorerie & Banque',
            compte_num: compteDepense,
            compte_libelle: compteLibelle,
            libelle: `Décaissement : ${t.libelle}`,
            debit_dzd: t.montant_dzd,
            credit_dzd: 0,
            chantier_id: t.chantier_id,
            chantier_nom: t.chantier_nom
          });
          generatedEcritures.push({
            id: `ecr-t-${t.id}-2`,
            piece_ref: pieceRef,
            date: t.date,
            journal_code: 'J-TRESO',
            journal_libelle: 'Journal Trésorerie & Banque',
            compte_num: '512000',
            compte_libelle: 'Banques & Trésorerie',
            libelle: `Crédit Compte Bancaire`,
            debit_dzd: 0,
            credit_dzd: t.montant_dzd,
            chantier_id: t.chantier_id,
            chantier_nom: t.chantier_nom
          });
        }
      });

    // 4. Déclarations Fiscales G50 -> Journal OD
    declarationsFiscales
      .filter(d => `${d.periode_annee}-${String(d.periode_mois).padStart(2, '0')}` === periodeKey)
      .forEach(d => {
        const pieceRef = `G50-${d.periode_mois}/${d.periode_annee}`;
        if (d.details_impots.tva_collectee > 0) {
          generatedEcritures.push({
            id: `ecr-g50-${d.id}-1`,
            piece_ref: pieceRef,
            date: d.date_declaration,
            journal_code: 'J-OD',
            journal_libelle: 'Journal Opérations Diverses & Fiscalité',
            compte_num: '445700',
            compte_libelle: 'TVA Collectée (Solde mensuel G50)',
            libelle: `Régularisation TVA Collectée G50`,
            debit_dzd: d.details_impots.tva_collectee,
            credit_dzd: 0
          });
        }
        if (d.details_impots.tva_deductible > 0) {
          generatedEcritures.push({
            id: `ecr-g50-${d.id}-2`,
            piece_ref: pieceRef,
            date: d.date_declaration,
            journal_code: 'J-OD',
            journal_libelle: 'Journal Opérations Diverses & Fiscalité',
            compte_num: '445600',
            compte_libelle: 'TVA Déductible (Solde mensuel G50)',
            libelle: `Imputation TVA Déductible G50`,
            debit_dzd: 0,
            credit_dzd: d.details_impots.tva_deductible
          });
        }
        if (d.details_impots.irg_salaires > 0) {
          generatedEcritures.push({
            id: `ecr-g50-${d.id}-3`,
            piece_ref: pieceRef,
            date: d.date_declaration,
            journal_code: 'J-OD',
            journal_libelle: 'Journal Opérations Diverses & Fiscalité',
            compte_num: '635000',
            compte_libelle: 'IRG Salaires retenu à la source',
            libelle: `Prélèvement IRG Salaires G50`,
            debit_dzd: d.details_impots.irg_salaires,
            credit_dzd: 0
          });
        }
        if (d.montant_total_dzd > 0) {
          generatedEcritures.push({
            id: `ecr-g50-${d.id}-4`,
            piece_ref: pieceRef,
            date: d.date_declaration,
            journal_code: 'J-OD',
            journal_libelle: 'Journal Opérations Diverses & Fiscalité',
            compte_num: '447000',
            compte_libelle: 'État - Impôts et taxes dus sur G50',
            libelle: `Dette fiscale nette G50 à payer Recette des Impôts`,
            debit_dzd: 0,
            credit_dzd: d.montant_total_dzd
          });
        }
      });

    const totalDebit = generatedEcritures.reduce((s, e) => s + e.debit_dzd, 0);
    const totalCredit = generatedEcritures.reduce((s, e) => s + e.credit_dzd, 0);

    const nowIso = new Date().toISOString();
    const newCloture: ClotureComptableMensuelle = {
      id: `clot-${periodeKey}`,
      periode_cle: periodeKey,
      annee,
      mois,
      statut: 'CLOTUREE',
      date_cloture: nowIso,
      cloture_par_id: currentUser?.id || 'user-compta',
      cloture_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Chef Comptable',
      total_debit_dzd: totalDebit,
      total_credit_dzd: totalCredit,
      nombre_ecritures: generatedEcritures.length,
      ecritures: generatedEcritures,
      observations: observations || `Clôture mensuelle automatisée de la période ${moisPadded}/${annee}. Génération des journaux SCF et verrouillage actif.`
    };

    setCloturesComptables(prev => [newCloture, ...prev.filter(c => c.periode_cle !== periodeKey)]);

    logOperation(
      'VALIDATION_FINANCIERE',
      'COMPTABILITE',
      'clotures_comptables',
      newCloture.id,
      `Exécution de la clôture comptable mensuelle pour la période ${moisPadded}/${annee} (${generatedEcritures.length} écritures SCF générées, Total: ${totalDebit.toLocaleString('fr-DZ')} DZD). Période verrouillée.`
    );

    return {
      success: true,
      message: `Clôture mensuelle ${moisPadded}/${annee} exécutée avec succès ! ${generatedEcritures.length} écritures SCF ont été générées et la période est désormais verrouillée.`,
      cloture: newCloture
    };
  };

  const deverrouillerPeriodeComptable = (periodeCle: string): { success: boolean; message: string } => {
    setCloturesComptables(prev => prev.map(c => c.periode_cle === periodeCle ? { ...c, statut: 'OUVERTE' as const } : c));
    logOperation(
      'MODIFICATION',
      'COMPTABILITE',
      'clotures_comptables',
      periodeCle,
      `Déverrouillage exceptionnel de la période comptable ${periodeCle} par la supervision.`
    );
    return {
      success: true,
      message: `La période comptable ${periodeCle} a été déverrouillée.`
    };
  };

  const creerFactureClient = (data: Omit<FactureClient, 'id' | 'created_at' | 'statut_paiement'>): FactureClient => {
    if (isPeriodeCloturee(data.date_facture)) {
      throw new Error(`Période verrouillée : La date ${data.date_facture} appartient à une période comptable clôturée et verrouillée.`);
    }

    const newFac: FactureClient = {
      ...data,
      id: `fac-cli-${Date.now()}`,
      statut_paiement: 'NON_PAYEE',
      created_at: new Date().toISOString()
    };
    setFacturesClients(prev => [newFac, ...prev]);
    logOperation('CREATION', 'COMPTABILITE', 'factures_clients', newFac.id, `Création facture client ${newFac.numero_facture} pour ${newFac.client_nom}`);
    return newFac;
  };

  const enregistrerTransaction = (data: Omit<TransactionFinanciere, 'id' | 'created_at'>): TransactionFinanciere => {
    if (isPeriodeCloturee(data.date)) {
      throw new Error(`Période verrouillée : La date ${data.date} appartient à une période comptable clôturée et verrouillée.`);
    }

    const newTr: TransactionFinanciere = {
      ...data,
      id: `tr-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    setTransactions(prev => [newTr, ...prev]);
    logOperation('CREATION', 'COMPTABILITE', 'transactions_financieres', newTr.id, `Enregistrement transaction ${newTr.libelle} (${newTr.montant_dzd} DZD)`);
    return newTr;
  };

  const payerFactureFournisseur = (factureId: string, compteBancaireId: string, reference: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (isPeriodeCloturee(todayStr)) {
      throw new Error(`Période verrouillée : Impossible d'enregistrer le paiement en date d'aujourd'hui (${todayStr}).`);
    }

    setFacturesFournisseurs(prev => prev.map(f => {
      if (f.id === factureId) {
        const updated = { ...f, statut_comptable: 'PAYEE' as const, compte_bancaire_societe_id: compteBancaireId, reference_virement: reference };
        
        // Enregistrer la transaction automatiquement
        enregistrerTransaction({
          date: todayStr,
          type: 'DEPENSE',
          categorie: 'ACHAT_MATERIAUX',
          libelle: `Règlement facture fournisseur ${f.numero_facture} - ${f.fournisseur_nom}`,
          montant_dzd: f.montant_ttc_dzd,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom,
          compte_bancaire_id: compteBancaireId,
          mode_paiement: f.mode_paiement,
          reference_paiement: reference,
          facture_id: f.id,
          cree_par_id: currentUser?.id || 'system'
        });

        return updated;
      }
      return f;
    }));
  };

  const payerFactureClient = (factureId: string, compteBancaireId: string, reference: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (isPeriodeCloturee(todayStr)) {
      throw new Error(`Période verrouillée : Impossible d'enregistrer l'encaissement en date d'aujourd'hui (${todayStr}).`);
    }

    setFacturesClients(prev => prev.map(f => {
      if (f.id === factureId) {
        const updated = { ...f, statut_paiement: 'PAYEE' as const };
        
        enregistrerTransaction({
          date: todayStr,
          type: 'RECETTE',
          categorie: 'VENTE_VEFA',
          libelle: `Encaissement facture client ${f.numero_facture} - ${f.client_nom}`,
          montant_dzd: f.montant_ttc_dzd,
          chantier_id: f.chantier_id,
          chantier_nom: f.chantier_nom,
          compte_bancaire_id: compteBancaireId,
          mode_paiement: 'VIREMENT_BANCAIRE',
          reference_paiement: reference,
          facture_id: f.id,
          cree_par_id: currentUser?.id || 'system'
        });

        return updated;
      }
      return f;
    }));
  };

  const soumettreDeclarationFiscale = (data: Omit<DeclarationFiscale, 'id' | 'created_at' | 'statut'>): DeclarationFiscale => {
    const periodeStr = `${data.periode_annee}-${String(data.periode_mois).padStart(2, '0')}`;
    if (isPeriodeCloturee(periodeStr)) {
      throw new Error(`Période verrouillée : La période fiscale ${data.periode_mois}/${data.periode_annee} est clôturée et verrouillée.`);
    }

    const newDec: DeclarationFiscale = {
      ...data,
      id: `dec-${Date.now()}`,
      statut: 'DECLAREE',
      created_at: new Date().toISOString()
    };
    setDeclarationsFiscales(prev => [newDec, ...prev]);
    logOperation('CREATION', 'COMPTABILITE', 'declarations_fiscales', newDec.id, `Soumission déclaration fiscale ${data.type} - Période ${data.periode_mois}/${data.periode_annee}`);
    return newDec;
  };

  // Module Juridique & Contentieux
  const ajouterContratJuridique = (data: Omit<ContratJuridique, 'id' | 'created_at' | 'historique_modifications' | 'pieces_jointes'>): ContratJuridique => {
    const nowIso = new Date().toISOString();
    const newCtr: ContratJuridique = {
      ...data,
      id: `ctr-${Date.now()}`,
      responsable_juridique_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable Juridique',
      historique_modifications: [{
        id: `h-${Date.now()}`,
        date: nowIso.split('T')[0],
        auteur: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Service Juridique',
        action: 'Création du contrat',
        details: `Saisie initiale du contrat ${data.numero_contrat}`
      }],
      pieces_jointes: [],
      created_at: nowIso
    };
    setContratsJuridiques(prev => [newCtr, ...prev]);
    logOperation('CREATION', 'JURIDIQUE', 'contrats_juridiques', newCtr.id, `Création contrat juridique ${newCtr.numero_contrat} (${newCtr.titre})`, newCtr.chantier_id);
    return newCtr;
  };

  const ajouterDocumentFoncier = (data: Omit<DocumentFoncierAdmin, 'id' | 'created_at' | 'pieces_jointes'>): DocumentFoncierAdmin => {
    const nowIso = new Date().toISOString();
    const newDoc: DocumentFoncierAdmin = {
      ...data,
      id: `fonc-${Date.now()}`,
      pieces_jointes: [],
      created_at: nowIso
    };
    setDocumentsFonciers(prev => [newDoc, ...prev]);
    logOperation('CREATION', 'JURIDIQUE', 'documents_fonciers', newDoc.id, `Ajout document foncier/administratif ${newDoc.reference_officielle} (${newDoc.titre})`, newDoc.chantier_id);
    return newDoc;
  };

  const ajouterDossierLitige = (data: Omit<DossierLitige, 'id' | 'created_at' | 'historique_audiences' | 'pieces_jointes'>): DossierLitige => {
    const nowIso = new Date().toISOString();
    const newLit: DossierLitige = {
      ...data,
      id: `lit-${Date.now()}`,
      historique_audiences: [],
      pieces_jointes: [],
      created_at: nowIso
    };
    setDossiersLitiges(prev => [newLit, ...prev]);
    logOperation('CREATION', 'JURIDIQUE', 'dossiers_litiges', newLit.id, `Ouverture dossier litige/contentieux ${newLit.numero_dossier} contre ${newLit.partie_adverse}`);
    return newLit;
  };

  const ajouterPieceJointeJuridique = (type: 'CONTRAT' | 'FONCIER' | 'LITIGE', targetId: string, titre: string, nom_fichier: string, taille_ko: number) => {
    const nowIso = new Date().toISOString();
    const newPj = {
      id: `pj-${Date.now()}`,
      titre,
      nom_fichier,
      taille_ko,
      date_upload: nowIso.split('T')[0]
    };

    if (type === 'CONTRAT') {
      setContratsJuridiques(prev => prev.map(c => c.id === targetId ? { ...c, pieces_jointes: [...c.pieces_jointes, newPj] } : c));
    } else if (type === 'FONCIER') {
      setDocumentsFonciers(prev => prev.map(f => f.id === targetId ? { ...f, pieces_jointes: [...f.pieces_jointes, newPj] } : f));
    } else {
      setDossiersLitiges(prev => prev.map(l => l.id === targetId ? { ...l, pieces_jointes: [...l.pieces_jointes, newPj] } : l));
    }
  };

  // Module Commercial & Promotion Immobilière
  const ajouterBienImmobilier = (data: Omit<BienImmobilier, 'id' | 'created_at' | 'updated_at' | 'historique_commercial'>): BienImmobilier => {
    const nowIso = new Date().toISOString();
    const newBien: BienImmobilier = {
      ...data,
      id: `bien-${Date.now()}`,
      historique_commercial: [{
        id: `hc-${Date.now()}`,
        date: nowIso.split('T')[0],
        action: 'CREATION',
        auteur: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Service Commercial',
        description: `Mise au catalogue du lot ${data.reference} (${data.type_bien}, ${data.superficie_habitable_m2}m²)`
      }],
      created_at: nowIso,
      updated_at: nowIso
    };
    setBiensImmobiliers(prev => [newBien, ...prev]);
    logOperation('CREATION', 'COMMERCIAL', 'biens_immobiliers', newBien.id, `Création lot commercial ${newBien.reference} on ${newBien.chantier_nom}`, newBien.chantier_id);
    return newBien;
  };

  const changerStatutBienImmobilier = (bienId: string, statut: StatutBienImmobilier, clientNom?: string, clientTel?: string, remarques?: string) => {
    const nowIso = new Date().toISOString();
    setBiensImmobiliers(prev => prev.map(b => {
      if (b.id === bienId) {
        const actionHist = statut === 'RESERVE' ? 'RESERVATION' : (statut === 'OPTION_RESERVATION' ? 'OPTION' : (statut === 'VENDU' ? 'CONTRAT_VEFA' : 'ANNULE'));
        const newHistEntry = {
          id: `hc-${Date.now()}`,
          date: nowIso.split('T')[0],
          action: actionHist as any,
          auteur: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Agent Commercial',
          description: `Changement de statut vers ${statut}.${clientNom ? ` Client: ${clientNom}` : ''}${remarques ? ` (${remarques})` : ''}`
        };
        return {
          ...b,
          statut,
          client_reservataire_nom: clientNom || b.client_reservataire_nom,
          client_reservataire_tel: clientTel || b.client_reservataire_tel,
          date_reservation: (statut === 'RESERVE' || statut === 'OPTION_RESERVATION') ? nowIso.split('T')[0] : b.date_reservation,
          date_vente_vefa: statut === 'VENDU' ? nowIso.split('T')[0] : b.date_vente_vefa,
          historique_commercial: [newHistEntry, ...b.historique_commercial],
          updated_at: nowIso
        };
      }
      return b;
    }));
    logOperation('MODIFICATION', 'COMMERCIAL', 'biens_immobiliers', bienId, `Mise à jour statut bien commercial ID: ${bienId} -> ${statut}`);
  };

  const ajouterClientProspect = (data: Omit<ClientProspect, 'id' | 'created_at' | 'numero_fiche' | 'nb_visites'>): ClientProspect => {
    const nowIso = new Date().toISOString();
    const numFiche = `CLI-2026-${String(clientsProspects.length + 1).padStart(4, '0')}`;
    const newCli: ClientProspect = {
      ...data,
      id: `cli-${Date.now()}`,
      numero_fiche: numFiche,
      nb_visites: 1,
      created_at: nowIso
    };
    setClientsProspects(prev => [newCli, ...prev]);
    logOperation('CREATION', 'COMMERCIAL', 'clients_prospects', newCli.id, `Création fiche prospect/client ${numFiche} (${newCli.nom} ${newCli.prenom})`);
    return newCli;
  };

  const creerReservationVEFA = (data: { bienId: string; clientId: string; notaireNom: string; prixConvenu: number }): ReservationVenteVEFA => {
    const bien = biensImmobiliers.find(b => b.id === data.bienId);
    const client = clientsProspects.find(c => c.id === data.clientId);
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split('T')[0];

    const prixTotal = data.prixConvenu || bien?.prix_vente_dzd || 15000000;
    const tranche1 = Math.round(prixTotal * 0.20);
    const tranche2 = Math.round(prixTotal * 0.15);
    const tranche3 = Math.round(prixTotal * 0.25);
    const tranche4 = Math.round(prixTotal * 0.20);
    const tranche5 = Math.round(prixTotal * 0.20);

    const newRes: ReservationVenteVEFA = {
      id: `res-${Date.now()}`,
      numero_contrat_vefa: `VEFA-2026-${bien?.reference.replace(/[^a-zA-Z0-9]/g, '')}-${Math.floor(100+Math.random()*900)}`,
      bien_id: data.bienId,
      bien_ref: bien?.reference || 'Réf Bien',
      chantier_id: bien?.chantier_id || 'cht-001',
      chantier_nom: bien?.chantier_nom || 'Projet BatiProm',
      client_id: data.clientId,
      client_nom: client ? `${client.nom} ${client.prenom}` : 'Client Acquéreur',
      client_nin: client?.nin || '000000000000000000',
      client_tel: client?.telephone || '0550000000',
      notaire_nom: data.notaireNom,
      date_reservation: todayStr,
      date_promesse_vefa: todayStr,
      prix_total_convenu_dzd: prixTotal,
      montant_encaisse_dzd: tranche1,
      solde_restant_dzd: prixTotal - tranche1,
      statut: 'PROMESSE_SIGNEE',
      echeancier_tranches: [
        { id: `tr-${Date.now()}-1`, libelle_tranche: 'Tranche 1 - Réservation (20%)', pct_exige: 20, montant_tranche_dzd: tranche1, date_echeance_prevue: todayStr, statut: 'PAYEE', date_reglement_effectif: todayStr, reference_recu_cpa: `REC-CPA-${Math.floor(10000+Math.random()*90000)}` },
        { id: `tr-${Date.now()}-2`, libelle_tranche: 'Tranche 2 - Fondations (15%)', pct_exige: 15, montant_tranche_dzd: tranche2, date_echeance_prevue: '2026-11-30', statut: 'EXIGIBLE' },
        { id: `tr-${Date.now()}-3`, libelle_tranche: 'Tranche 3 - Structure (25%)', pct_exige: 25, montant_tranche_dzd: tranche3, date_echeance_prevue: '2027-02-28', statut: 'EN_ATTENTE' },
        { id: `tr-${Date.now()}-4`, libelle_tranche: 'Tranche 4 - Second-œuvre (20%)', pct_exige: 20, montant_tranche_dzd: tranche4, date_echeance_prevue: '2027-05-31', statut: 'EN_ATTENTE' },
        { id: `tr-${Date.now()}-5`, libelle_tranche: 'Tranche 5 - Clefs / Livraison (20%)', pct_exige: 20, montant_tranche_dzd: tranche5, date_echeance_prevue: '2027-08-31', statut: 'EN_ATTENTE' }
      ],
      created_at: nowIso
    };

    setReservationsVEFA(prev => [newRes, ...prev]);

    // Mettre à jour le statut du bien vers "RESERVE"
    changerStatutBienImmobilier(data.bienId, 'RESERVE', newRes.client_nom, newRes.client_tel, `Réservation VEFA ${newRes.numero_contrat_vefa}`);

    logOperation('CREATION', 'COMMERCIAL', 'reservations_vefa', newRes.id, `Création contrat réservation VEFA ${newRes.numero_contrat_vefa} pour le lot ${newRes.bien_ref}`);

    return newRes;
  };

  // Service Technique
  const ajouterLotTravaux = (lot: Omit<LotTravaux, 'id'>): LotTravaux => {
    const newLot: LotTravaux = {
      ...lot,
      id: `lot-${Date.now()}`
    };
    setLotsTravaux(prev => [...prev, newLot]);
    logOperation('CREATION', 'TECHNIQUE', 'lots_travaux', newLot.id, `Création du lot de travaux ${newLot.code_lot} - ${newLot.libelle}`);
    return newLot;
  };

  const ajouterPosteTravaux = (poste: Omit<PosteTravaux, 'id'>): PosteTravaux => {
    const newPoste: PosteTravaux = {
      ...poste,
      id: `pos-${Date.now()}`
    };
    setPostesTravaux(prev => [...prev, newPoste]);
    fetch('/api/technique/postes-travaux', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newPoste)
    }).catch(() => {});
    logOperation('CREATION', 'TECHNIQUE', 'postes_travaux', newPoste.id, `Création du poste ${newPoste.code_article} - ${newPoste.designation}`);
    return newPoste;
  };

  const ajouterMetre = (data: Omit<MetreVérification, 'id' | 'statut'>): MetreVérification => {
    const newMetre: MetreVérification = {
      ...data,
      id: `met-${Date.now()}`,
      statut: 'TRANSMIS'
    };
    setMetres(prev => [newMetre, ...prev]);

    const targetPoste = postesTravaux.find(p => p.id === data.poste_id);
    const targetStruct = structuresChantier.find(s => s.id === data.structure_id);
    const targetChantier = allChantiers.find(c => c.id === targetStruct?.chantier_id);

    // Notification systématique : Direction Générale pour arbitrage, Direction Technique pour information
    notifierDemandeChantier({
      titre: `Attachement métré terrain : ${data.saisi_par_nom}`,
      message: `Relevé contradictoire de métré saisi par ${data.saisi_par_nom} (Poste : "${targetPoste?.designation || data.poste_id}", Quantité constatée : ${data.quantite_executee}). Transmis pour arbitrage préalable Direction.`,
      module: 'TECHNIQUE',
      chantierId: targetStruct?.chantier_id,
      chantierNom: targetChantier?.nom_projet,
      entiteType: 'SITUATION_TRAVAUX',
      entiteId: newMetre.id,
      lienAction: '/metres',
      servicesCentraux: [
        { id: 'user-tech', role: 'RESPONSABLE_TECHNIQUE', nom: 'Direction Technique & Travaux' }
      ]
    });

    logOperation('CREATION', 'TECHNIQUE', 'metres_verifications', newMetre.id, `Saisie d'un nouveau métré par ${data.saisi_par_nom}`);
    return newMetre;
  };

  const validerMetre = (metreId: string, decision: 'VALIDE' | 'REJETE') => {
    setMetres(prev => prev.map(m => m.id === metreId ? { ...m, statut: decision } : m));
    logOperation(decision === 'VALIDE' ? 'APPROBATION_TECHNIQUE' : 'MODIFICATION', 'TECHNIQUE', 'metres_verifications', metreId, `Décision sur métré : ${decision}`);
  };

  const soumettreRapportChantier = (data: Omit<RapportChantier, 'id' | 'statut'>): RapportChantier => {
    const newRap: RapportChantier = {
      ...data,
      id: `rap-${Date.now()}`,
      statut: 'VALIDE'
    };
    setRapportsChantier(prev => [newRap, ...prev]);
    logOperation('CREATION', 'TECHNIQUE', 'rapports_chantier', newRap.id, `Nouveau rapport ${data.type} du ${data.date_rapport}`);
    return newRap;
  };

  const ajouterControleCTC = (ctc: Omit<ControleCTC, 'id'>): ControleCTC => {
    const newCtc: ControleCTC = {
      ...ctc,
      id: `ctc-${Date.now()}`
    };
    setControlesCTC(prev => [newCtc, ...prev]);
    logOperation('CREATION', 'TECHNIQUE', 'controles_ctc', newCtc.id, `Ajout PV Contrôle CTC ${newCtc.numero_pv} - Avis ${newCtc.avis}`);
    return newCtc;
  };

  const ajouterPlanBET = (plan: Omit<PlanBET, 'id'>): PlanBET => {
    const newPlan: PlanBET = {
      ...plan,
      id: `pln-${Date.now()}`
    };
    setPlansBET(prev => [newPlan, ...prev]);
    logOperation('CREATION', 'TECHNIQUE', 'plans_bet', newPlan.id, `Diffusion plan BET ${newPlan.code_plan} Indice ${newPlan.indice}`);
    return newPlan;
  };

  const ajouterSituationTravaux = (sit: Omit<SituationTravaux, 'id'>): SituationTravaux => {
    const newSit: SituationTravaux = {
      ...sit,
      id: `sit-${Date.now()}`
    };
    setSituationsTravaux(prev => [newSit, ...prev]);

    const cNom = allChantiers.find(c => c.id === sit.chantier_id)?.nom_projet || 'Chantier';

    // Notification systématique : Direction Générale pour validation, Direction Technique & Comptabilité pour information
    notifierDemandeChantier({
      titre: `Situation de travaux sous-traitant : ${newSit.numero_situation}`,
      message: `Situation de travaux transmise par ${newSit.entreprise_sous_traitante} pour le chantier "${cNom}" (Mois: ${newSit.periode_mois}, Montant cumulé: ${newSit.montant_cumule_ht_dzd.toLocaleString('fr-DZ')} DZD). Validation Direction requise avant paiement.`,
      module: 'TECHNIQUE',
      chantierId: sit.chantier_id,
      chantierNom: cNom,
      entiteType: 'SITUATION_TRAVAUX',
      entiteId: newSit.id,
      lienAction: '/suivi-travaux',
      servicesCentraux: [
        { id: 'user-tech', role: 'RESPONSABLE_TECHNIQUE', nom: 'Direction Technique & Travaux' },
        { id: 'user-compta', role: 'RESPONSABLE_COMPTABILITE', nom: 'Farid Saidi (Comptabilité & Fiscalité)' }
      ]
    });

    logOperation('CREATION', 'TECHNIQUE', 'situations_travaux', newSit.id, `Création situation travaux ${newSit.numero_situation}`);
    return newSit;
  };

  // ==========================================
  // CHEF DE PROJET & PLANIFICATION DES TRAVAUX
  // ==========================================

  const affecterEmployeBatiment = (
    employeId: string,
    batimentId: string,
    batimentNom: string
  ): { success: boolean; message: string } => {
    const emp = employes.find(e => e.id === employeId);
    if (!emp) return { success: false, message: 'Employé introuvable.' };

    if (currentUser?.type === 'CHANTIER' && !currentUser.chantiers_assignes.includes(emp.chantier_actuel_id)) {
      return { success: false, message: 'Accès refusé : cet employé n’appartient pas à votre chantier.' };
    }

    const nowIso = new Date().toISOString();
    const dateStr = nowIso.split('T')[0];

    setEmployes(prev =>
      prev.map(e =>
        e.id === employeId
          ? {
              ...e,
              batiment_id: batimentId || undefined,
              batiment_nom: batimentNom || undefined,
              date_affectation_batiment: dateStr,
              updated_at: nowIso
            }
          : e
      )
    );

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('batiprom_employes_batiments');
        const map = raw ? JSON.parse(raw) : {};
        map[employeId] = {
          batiment_id: batimentId || undefined,
          batiment_nom: batimentNom || undefined,
          date_affectation_batiment: dateStr
        };
        localStorage.setItem('batiprom_employes_batiments', JSON.stringify(map));
      } catch {}
    }

    logOperation(
      'MODIFICATION',
      'CHEF_PROJET',
      'rh_employes',
      employeId,
      `Affectation de ${emp.prenom} ${emp.nom} (${emp.matricule}) au bâtiment "${batimentNom || 'Non affecté'}" par le Chef de Projet.`,
      emp.chantier_actuel_id
    );

    fetch('/api/rh/employes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        id: employeId,
        batiment_id: batimentId || null,
        batiment_nom: batimentNom || null,
        date_affectation_batiment: dateStr
      })
    }).catch(() => {});

    return {
      success: true,
      message: `${emp.prenom} ${emp.nom} affecté(e) à "${batimentNom}" avec succès.`
    };
  };

  const ajouterStructureBatiment = (
    chantierId: string,
    libelle: string,
    type: 'BATIMENT' | 'BLOC' | 'ETAGE' | 'OUVRAGE' = 'BATIMENT'
  ): StructureChantier => {
    const newStruct: StructureChantier = {
      id: `struct-${Date.now()}`,
      chantier_id: chantierId,
      type,
      libelle: libelle.trim()
    };
    setStructuresChantier(prev => [...prev, newStruct]);
    fetch('/api/technique/structures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newStruct)
    }).catch(() => {});
    logOperation('CREATION', 'CHEF_PROJET', 'structures_chantier', newStruct.id, `Création de la structure "${newStruct.libelle}" (${type})`, chantierId);
    return newStruct;
  };

  const viserDemandeAchatChefProjet = (
    daId: string,
    decision: 'VALIDER' | 'REFUSER',
    commentaire?: string
  ): { success: boolean; message: string } => {
    const da = demandesAchat.find(d => d.id === daId);
    if (!da) return { success: false, message: "Demande d'achat introuvable." };

    if (da.statut !== 'EN_ATTENTE_CHEF_PROJET') {
      return { success: false, message: "Cette demande d'achat n'est pas en attente de visa du Chef de Projet." };
    }

    if (currentUser?.type === 'CHANTIER' && !currentUser.chantiers_assignes.includes(da.chantier_id)) {
      return { success: false, message: 'Accès refusé : cette DA ne concerne pas votre chantier assigné.' };
    }

    const nowIso = new Date().toISOString();
    const auteurNom = currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Chef de Projet';
    const nextStatut: StatutDemandeAchat = decision === 'VALIDER' ? 'EN_ATTENTE_DIRECTION' : 'REFUSEE';

    const newHist: DemandeAchatValidationHistorique = {
      id: `hist-cp-${Date.now()}`,
      statut_precedent: da.statut,
      nouveau_statut: nextStatut,
      auteur_id: currentUser?.id || 'user-cp',
      auteur_nom: auteurNom,
      auteur_role: 'Chef de Projet (Chantier)',
      date: nowIso,
      commentaire:
        commentaire?.trim() ||
        (decision === 'VALIDER'
          ? 'Demande visée par le Chef de Projet après vérification terrain. Transmise à la Direction Générale.'
          : 'Demande refusée par le Chef de Projet.')
    };

    setDemandesAchat(prev =>
      prev.map(d =>
        d.id === daId
          ? {
              ...d,
              statut: nextStatut,
              historique_validations: [...d.historique_validations, newHist],
              updated_at: nowIso
            }
          : d
      )
    );

    fetch('/api/approvisionnements/demandes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        id: daId,
        statut: nextStatut,
        historique_validations: [...da.historique_validations, newHist]
      })
    }).catch(() => {});

    // Marquer l'éventuelle notification Chef de Projet comme traitée
    setNotifications(prev =>
      prev.map(n =>
        n.entite_type === 'DEMANDE_ACHAT' && n.entite_id === daId && n.statut_validation === 'EN_ATTENTE'
          ? { ...n, statut_validation: decision === 'VALIDER' ? 'VALIDE' : 'REFUSE', lu: true, date_lecture: nowIso }
          : n
      )
    );

    if (decision === 'VALIDER') {
      notifierDemandeChantier({
        titre: `Demande d'Achat visée par Chef de Projet : ${da.numero_da}`,
        message: `La DA ${da.numero_da} (${da.quantite_demandee} ${da.unite_mesure} de "${da.designation_produit}") pour "${da.chantier_nom}" a été visée par ${auteurNom} (Chef de Projet). En attente de validation finale de la Direction Générale.`,
        module: 'APPROVISIONNEMENTS',
        chantierId: da.chantier_id,
        chantierNom: da.chantier_nom,
        entiteType: 'DEMANDE_ACHAT',
        entiteId: da.id,
        lienAction: '/approvisionnements',
        priorite: da.niveau_urgence === 'CRITIQUE_ARRET_CHANTIER' ? 'URGENTE' : (da.niveau_urgence === 'URGENT' ? 'HAUTE' : 'NORMALE'),
        servicesCentraux: [
          { id: 'user-compta', role: 'RESPONSABLE_COMPTABILITE', nom: 'Farid Saidi (Comptabilité & Contrôle)' },
          { id: 'user-appro', role: 'RESPONSABLE_APPROVISIONNEMENTS', nom: 'Yacine Bouzid (Approvisionnements)' }
        ]
      });
    } else {
      const feedbackNotif: Notification = {
        id: `notif-cp-ref-${Date.now()}`,
        created_at: nowIso,
        titre: `DA refusée par le Chef de Projet : ${da.numero_da}`,
        message: `Votre demande ${da.numero_da} (${da.designation_produit}) a été refusée par ${auteurNom}. Motif : ${newHist.commentaire}`,
        type: 'AVERTISSEMENT',
        priorite: 'HAUTE',
        module: 'APPROVISIONNEMENTS',
        destinataire_id: da.demandeur_id,
        destinataire_role: 'CONDUCTEUR_TRAVAUX',
        destinataire_nom: da.demandeur_nom,
        chantier_id: da.chantier_id,
        chantier_nom: da.chantier_nom,
        entite_type: 'DEMANDE_ACHAT',
        entite_id: da.id,
        lu: false,
        lien_action: '/suivi-travaux'
      };
      setNotifications(prev => [feedbackNotif, ...prev]);
    }

    logOperation(
      'APPROBATION_TECHNIQUE',
      'CHEF_PROJET',
      'appro_demandes_achat',
      daId,
      decision === 'VALIDER'
        ? `Visa Chef de Projet accordé sur DA ${da.numero_da} (${da.designation_produit}) -> transmise à la Direction.`
        : `Refus Chef de Projet sur DA ${da.numero_da}. Motif: ${newHist.commentaire}`,
      da.chantier_id
    );

    return {
      success: true,
      message:
        decision === 'VALIDER'
          ? `DA ${da.numero_da} visée et transmise à la Direction Générale.`
          : `DA ${da.numero_da} refusée et notifiée au Conducteur de Travaux.`
    };
  };

  const ajouterTachePlanning = (data: Omit<TachePlanning, 'id' | 'created_at' | 'updated_at'>): TachePlanning => {
    const nowIso = new Date().toISOString();
    const newTache: TachePlanning = {
      ...data,
      id: `plan-${Date.now()}`,
      cree_par_id: currentUser?.id,
      cree_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Chef de Projet',
      created_at: nowIso,
      updated_at: nowIso
    };
    setTachesPlanning(prev => [newTache, ...prev]);
    fetch('/api/technique/planning', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newTache)
    }).catch(() => {});
    logOperation('CREATION', 'PLANIFICATION', 'taches_planning', newTache.id, `Ajout tâche planning "${newTache.titre}" (${newTache.date_debut} -> ${newTache.date_fin})`, newTache.chantier_id);
    return newTache;
  };

  const modifierTachePlanning = (id: string, updates: Partial<TachePlanning>) => {
    const nowIso = new Date().toISOString();
    setTachesPlanning(prev =>
      prev.map(t => (t.id === id ? { ...t, ...updates, updated_at: nowIso } : t))
    );
    fetch('/api/technique/planning', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id, ...updates })
    }).catch(() => {});
    logOperation('MODIFICATION', 'PLANIFICATION', 'taches_planning', id, `Mise à jour tâche planning ${id}`);
  };

  const supprimerTachePlanning = (id: string) => {
    setTachesPlanning(prev => prev.filter(t => t.id !== id));
    fetch(`/api/technique/planning?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include'
    }).catch(() => {});
    logOperation('SUPPRESSION', 'PLANIFICATION', 'taches_planning', id, `Suppression tâche planning ${id}`);
  };

  const validerSituationTravaux = (id: string, statut: SituationTravaux['statut']) => {
    setSituationsTravaux(prev => prev.map(s => s.id === id ? { ...s, statut, valide_par_nom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : undefined } : s));
    logOperation('APPROBATION_TECHNIQUE', 'TECHNIQUE', 'situations_travaux', id, `Validation situation travaux -> ${statut}`);
  };

  return (
    <AppContext.Provider
      value={{
        entreprise,
        updateEntreprise,
        comptesBancaires,
        addCompteBancaire,
        updateCompteBancaire,
        deleteCompteBancaire,
        parametresGeneraux,
        updateParametresGeneraux,
        currentLanguage,
        setLanguage,
        isRtl,
        authChecking,
        theme,
        setTheme,
        toggleTheme,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        toggleMobileMenu,
        deleteChantierControlled,
        chantiers: authorizedChantiers,
        allChantiers,
        selectedChantierId,
        setSelectedChantierId,
        currentChantier,
        addChantier,
        updateChantier,
        currentUser,
        isAuthenticated: !!currentUser,
        login,
        setupInitialAdmin,
        logout,
        switchUserPersona,
        resetUserPassword,
        changePassword,
        utilisateurs,
        addUtilisateur,
        updateUtilisateur,
        deleteUtilisateur,
        getUserSessions,
        revokeSession,
        roles,
        permissions,
        rolePermissions,
        updateRolePermission,
        saveRbacMatrix,
        verifyAccess,
        hasPermission,
        notifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        traiterValidationNotificationDirection,
        auditLogs,
        logOperation,
        documents,
        addDocument,

        // Messagerie & Canaux
        messages,
        unreadMessagesCount,
        envoyerMessage,
        marquerMessageLu,
        marquerConversationLue,
        creerGroupeDiscussion,
        
        // RH & Pointage
        employes,
        addEmploye,
        updateEmploye,
        transfererEmploye,
        affectationsHistorique,
        congesAbsences,
        addCongeAbsence,
        updateCongeStatut,
        pointages,
        enregistrerPointage,
        demandesDerogation,
        soumettreDemandeDerogationPointage,
        traiterDemandeDerogation,
        simulatedPointageTime,
        setSimulatedPointageTime,

        // Achats & Approvisionnements (Circuit Direct Chantiers)
        fournisseurs,
        demandesAchat,
        comparaisonsOffres,
        bonsCommande,
        receptionsChantier,
        facturesFournisseurs,
        creerDemandeAchat,
        validerDemandeAchatComptabilite,
        enregistrerOffresFournisseurs,
        choisirOffreRetenue,
        emettreBonCommande,
        enregistrerReceptionChantier,
        enregistrerFactureFournisseur,
        validerFactureCompta,
        addFournisseur,
        updateFournisseur,

        // Magasin & Gestion des Stocks
        articlesStock,
        mouvementsStock,
        bonsSortie,
        transfertsInterChantier,
        inventairesMagasin,
        outillagesMagasin,
        mouvementsOutillage,
        ajouterOutillage,
        preterOutillage,
        retournerOutillage,
        supprimerOutillage,
        creerBonSortie,
        validerBonSortieConducteur,
        confirmerBonSortieMagasinier,
        creerTransfertInterChantier,
        enregistrerInventaire,
        ajouterArticleStock,

        // Matériel & Parc Automobile
        vehicules,
        entretiens,
        piecesRemplacables,
        ajouterVehicule,
        modifierVehicule,
        supprimerVehicule,
        affecterVehiculeChantier,
        mettreAJourCompteur,
        enregistrerEntretien,
        declarerPanne,
        renouvelerAssurance,
        gererPieceRemplacable,
        modifierEtatPieceRemplacable,
        supprimerPieceRemplacable,
        permuterPneus,
        remplacerPieceRemplacable,

        // Comptabilité & Fiscalité
        facturesClients,
        transactions,
        declarationsFiscales,
        cloturesComptables,
        isPeriodeCloturee,
        executerClotureMensuelle,
        deverrouillerPeriodeComptable,
        creerFactureClient,
        enregistrerTransaction,
        payerFactureFournisseur,
        payerFactureClient,
        soumettreDeclarationFiscale,

        // Module Juridique & Contentieux
        contratsJuridiques,
        documentsFonciers,
        dossiersLitiges,
        ajouterContratJuridique,
        ajouterDocumentFoncier,
        ajouterDossierLitige,
        ajouterPieceJointeJuridique,

        // Module Commercial & Promotion Immobilière
        biensImmobiliers,
        clientsProspects,
        reservationsVEFA,
        ajouterBienImmobilier,
        changerStatutBienImmobilier,
        ajouterClientProspect,
        creerReservationVEFA,

        // Service Technique
        lotsTravaux,
        structuresChantier,
        postesTravaux,
        metres,
        rapportsChantier,
        controlesCTC,
        plansBET,
        situationsTravaux,
        ajouterLotTravaux,
        ajouterPosteTravaux,
        ajouterMetre,
        validerMetre,
        soumettreRapportChantier,
        ajouterControleCTC,
        ajouterPlanBET,
        ajouterSituationTravaux,
        validerSituationTravaux,

        // Chef de Projet & Planification des Travaux
        affecterEmployeBatiment,
        ajouterStructureBatiment,
        viserDemandeAchatChefProjet,
        tachesPlanning,
        ajouterTachePlanning,
        modifierTachePlanning,
        supprimerTachePlanning,

        activeNav,
        setActiveNav,
        securityViolation,
        clearSecurityViolation
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};



