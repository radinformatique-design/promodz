# Guides d'Utilisation par Profil — BatiProm Algérie ERP

Ce document présente le guide pratique pas-à-pas pour chacun des **12 profils utilisateurs** de la plateforme **BatiProm Algérie ERP** (Siège Central & Chantiers), selon le cloisonnement modulaire strict de l'application.

---

## Règles Communes à Tous les Utilisateurs

- **Connexion & Sécurité** : Connectez-vous avec votre email professionnel et votre mot de passe. Un bouton Soleil/Lune permet de basculer entre le mode clair et le mode sombre.
- **Navigation Mobile (Android / iPhone)** : Utilisez le bouton menu (☰) en haut à gauche pour ouvrir le tiroir de navigation, ou la barre rapide en bas de l'écran (`Modules`, `Mon Espace`, `GED`, `Chat`, `Alertes`). Le bouton de déconnexion est accessible directement en haut à droite et en bas du menu latéral.
- **Outils Transversaux** :
  - **Notifications** : Alertes en temps réel (validations en attente, seuils de stock, incidents).
  - **Messagerie & Canaux** : Échanges internes entre le siège et les chantiers.
  - **Documents & GED** : Consultation et archivage des pièces justificatives (selon vos droits RBAC).

---

## I. PROFILS SIÈGE CENTRAL (Multi-Chantiers)

### 1. Administrateur Central
**Menus accessibles :** Tous les modules (`Tableau de bord`, `Espace Gérant`, `Chantiers`, `Suivi des travaux`, `Métrés`, `Pointage`, `Matériel`, `Approvisionnements`, `Magasin`, `RH`, `Commercial`, `Comptabilité`, `Juridique`, `Administration`, `Documents & GED`, `Notifications`, `Messagerie`, `Paramètres`).

**Tâches principales :**
1. **Suivre l'activité globale et les journaux** :
   - Ouvrir **Tableau de bord** → onglet **`Vue Globale (KPIs)`** pour consulter les 7 indicateurs (chantiers, effectifs, achats, dépenses, alertes, notifications, avancement).
   - Ouvrir **Tableau de bord** → onglet **`Journal de Chantier`** pour auditer l'historique des rapports journaliers (filtres par chantier, type, dates, alertes, export CSV).
2. **Gérer les utilisateurs et permissions (RBAC)** :
   - Ouvrir **Administration** → **`Utilisateurs`** pour créer, modifier, suspendre ou réinitialiser le mot de passe d'un compte.
   - Assigner le périmètre (`CENTRAL` ou `CHANTIER`) et les chantiers autorisés.
   - Configurer les 7 droits (`Consulter`, `Ajouter`, `Modifier`, `Supprimer`, `Valider`, `Refuser`, `Exporter`) dans **`Matrice RBAC`**.
3. **Sécurité & Continuité (PRA)** :
   - Consulter **`Sessions Actives`** et **`Journal d'Audit`**.
   - Créer et télécharger des sauvegardes JSON dans **`Sauvegardes & Restauration`**.
4. **Paramétrage général** :
   - Ouvrir **Paramètres** pour configurer l'entreprise, les chantiers et les comptes bancaires.

---

### 2. Gérant de l'Entreprise
**Menus accessibles :** `Tableau de bord`, `Espace Gérant (Global)`, `Administration`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Pilotage exécutif** :
   - Ouvrir **Tableau de bord** → **`Vue Globale (KPIs)`** pour la synthèse financière et physique.
   - Ouvrir **Tableau de bord** → **`Journal de Chantier`** pour suivre les rapports quotidiens des conducteurs de travaux, les effectifs mobilisés, les intempéries et les incidents HSE.
2. **Espace Gérant (Global)** :
   - Superviser la rentabilité globale, les engagements budgétaires et les validations stratégiques depuis un tableau de bord dédié.
3. **Gouvernance & Audit** :
   - Dans **Administration**, consulter les utilisateurs, les sessions actives, le journal d'audit et les sauvegardes.

---

### 3. Responsable Technique & BET
**Menus accessibles :** `Tableau de bord`, `Chantiers (Projets)`, `Métrés`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Gérer les projets et lots** :
   - Ouvrir **Chantiers (Projets)** pour suivre l'avancement physique des résidences et les fiches projets.
2. **Contrôle Technique, Métrés & Plans BET** :
   - Ouvrir **Métrés** :
     - **`Métrés & Attachements`** : vérifier les quantitatifs saisis par les métreurs.
     - **`Lots & BPU`** : suivre les lots techniques et postes de travaux.
     - **`Situations Sous-traitants`** : contrôler et viser les situations de travaux.
     - **`Plans BET & Indices BPE`** : diffuser et suivre les plans validés « Bon Pour Exécution ».
3. **Suivre les journaux de chantier** :
   - Ouvrir **Métrés** → onglet **`Historique Journaux`** pour consulter chronologiquement les rapports des conducteurs de travaux (effectifs, engins, intempéries, anomalies, export CSV).

---

### 4. Responsable Ressources Humaines (RH)
**Menus accessibles :** `Tableau de bord`, `Ressources humaines`, `Pointage & Présences`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Gestion du personnel** :
   - Ouvrir **Ressources humaines** pour gérer les dossiers employés (cadres siège, ouvriers chantiers), contrats, qualifications et demandes de congés.
2. **Suivi des présences & paie** :
   - Ouvrir **Pointage & Présences** pour consulter les feuilles de pointage remontées par les chantiers, contrôler les heures travaillées et préparer les éléments de paie.

---

### 5. Responsable Juridique & Foncier
**Menus accessibles :** `Tableau de bord`, `Juridique`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Dossiers fonciers & contrats** :
   - Ouvrir **Juridique** pour gérer les actes de propriété, permis de construire, contrats de sous-traitance, marchés et conventions.
2. **Contentieux & Litiges** :
   - Enregistrer et suivre les litiges en cours, mises en demeure et échéances réglementaires.
3. **Archivage légal** :
   - Centraliser les pièces contractuelles numérisées dans **Documents & GED**.

---

### 6. Responsable Comptabilité & Fiscalité
**Menus accessibles :** `Tableau de bord`, `Comptabilité et fiscalité`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Validation budgétaire des achats** :
   - Vérifier les demandes d'achat transmises pour contrôle financier avant bon de commande.
2. **Tenue des journaux comptables** :
   - Ouvrir **Comptabilité et fiscalité** pour suivre les journaux (`J-VENTES` VEFA, `J-ACHATS` & sous-traitance, `J-TRESO` trésorerie & banque), les factures fournisseurs et les règlements.
3. **Fiscalité & Trésorerie** :
   - Suivre les échéances fiscales (TVA, TAP, IBS) et la position des comptes bancaires/séquestres.

---

### 7. Responsable Matériel & Parc Engins
**Menus accessibles :** `Tableau de bord`, `Matériel`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Affectation du parc** :
   - Ouvrir **Matériel** pour gérer l'inventaire des engins (grues, pelles, bétonnières, véhicules) et leur affectation par chantier.
2. **Maintenance & Contrôles** :
   - Planifier les entretiens préventifs, suivre les pannes signalées et contrôler les documents réglementaires (assurances, visites techniques).

---

### 8. Responsable Commercial & VEFA
**Menus accessibles :** `Tableau de bord`, `Commercial`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Catalogue des biens** :
   - Ouvrir **Commercial** pour consulter la disponibilité des lots (logements F2/F3/F4/duplex, locaux commerciaux, parkings) par projet.
2. **Clients, Réservations & VEFA** :
   - Enregistrer les prospects et acquéreurs, générer les réservations et suivre les appels de fonds selon l'avancement des travaux.

---

### 9. Responsable Approvisionnements & Achats
**Menus accessibles :** `Tableau de bord`, `Approvisionnements`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Traitement des Demandes d'Achat (DA)** :
   - Ouvrir **Approvisionnements** pour réceptionner les DA émises par les conducteurs de travaux, comparer les offres fournisseurs et émettre les Bons de Commande (BC).
2. **Suivi des fournisseurs & livraisons** :
   - Gérer la base fournisseurs, suivre les livraisons sur chantier et consulter l'état des stocks chantiers depuis l'onglet dédié du module Approvisionnements.

---

## II. PROFILS CHANTIER (Restreints aux Chantiers Assignés)

### 10. Conducteur de Travaux
**Menus accessibles :** `Tableau de bord`, `Suivi des travaux`, `Pointage & Présences`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Rédiger le Journal de Chantier (Rapport Journalier)** :
   - Ouvrir **Suivi des travaux** → onglet **`Journal de Chantier`**.
   - Cliquer sur **`+ Nouveau Rapport Journalier`** : renseigner la date, la météo, les heures d'intempéries, l'effectif présent, les engins sur site, les activités réalisées, les anomalies/retards et les incidents HSE.
   - Consulter l'historique complet en mode Chronologie, Tableau ou Cartes.
2. **Viser les Métrés & Contrôles CTC** :
   - Onglet **`Visas Métrés`** : valider ou rejeter les attachements saisis par le métreur.
   - Onglet **`Contrôle CTC & Coulage`** : enregistrer les PV de visite CTC (ferraillage, coulage béton, éprouvettes 28j).
3. **Piloter les stocks & demandes du site** :
   - Onglet **`État Magasin & Stocks`** : viser les Bons de Sortie (BS) demandés par le magasinier.
   - Onglet **`Demandes d'Achat`** : créer une DA vers le service Approvisionnements.
4. **Pointage des équipes** :
   - Ouvrir **Pointage & Présences** pour saisir/valider la présence quotidienne des ouvriers du chantier.

---

### 11. Métreur Vérificateur
**Menus accessibles :** `Tableau de bord`, `Métrés`, `Documents & GED`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Saisir les métrés contradictoires** :
   - Ouvrir **Métrés** → **`Métrés & Attachements`**.
   - Cliquer sur **`+ Nouveau Métré`**, sélectionner le lot/poste de travaux et la structure (bâtiment/bloc), saisir la quantité exécutée et les détails de calcul, puis transmettre pour visa au Conducteur de Travaux.
2. **Suivre les BPU, Situations & Plans** :
   - Consulter les onglets **`Lots & BPU`**, **`Situations Sous-traitants`** et **`Plans BET & Indices BPE`**.
   - Consulter **`Historique Journaux`** pour recouper l'avancement quotidien avec les quantités mesurées.

---

### 12. Magasinier
**Menus accessibles :** `Tableau de bord`, `Magasin & Stocks`, `Notifications`, `Messagerie`.

**Tâches principales :**
1. **Suivre l'état des stocks du chantier** :
   - Ouvrir **Magasin & Stocks** pour consulter les quantités disponibles (ciment, acier, agrégats, quincaillerie) et repérer les articles sous le seuil d'alerte minimum.
2. **Réceptionner les livraisons (Entrées)** :
   - Enregistrer les entrées en stock à la réception des bons de livraison fournisseurs.
3. **Gérer les Bons de Sortie (Sorties)** :
   - Créer les Bons de Sortie pour les besoins des équipes chantier (soumis au visa du Conducteur de Travaux selon le circuit de séparation des fonctions).
