# BatiProm Algérie — Next.js & PostgreSQL ERP

Système ERP de gouvernance et gestion multi-chantiers pour promoteurs immobiliers en Algérie, basé sur **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4** et **PostgreSQL (Prisma ORM)**.

---

## 🏗️ Architecture Technique

- **Frontend & SSR :** Next.js 16 (App Router, Server & Client Components) + React 19
- **Style :** Tailwind CSS v4
- **Composants d'icônes :** Lucide React
- **Base de données :** PostgreSQL (Supabase)
- **ORM & Typage DB :** Prisma ORM v6
- **API Backend :** Next.js Route Handlers (`app/api/*`) remplaçant le serveur Express

---

## 📁 Structure du Projet

```text
promodz/
├── app/
│   ├── api/
│   │   ├── chantiers/route.ts
│   │   ├── materiel/parc/route.ts
│   │   └── rh/employes/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/          # Composants réutilisables (Header, Sidebar, Search, etc.)
├── context/             # AppContext & State de l'application
├── data/                # Schémas et données initiales BTP Algérie
├── lib/
│   └── prisma.ts        # Singleton Prisma Client pour Next.js
├── prisma/
│   ├── schema.prisma    # Modélisation PostgreSQL (28+ tables relationnelles)
│   └── seed.ts          # Script d'importation des données démo dans PostgreSQL
├── services/            # Services métier (RBAC, Audit, Sécurité, Matériel)
├── types/               # Typage TypeScript BTP complet
├── views/               # Vues métiers (Chantiers, RH, Appro, Matériel, VEFA...)
└── .env                 # Variables d'environnement & connexion PostgreSQL
```

---

## 🚀 Démarrage Rapide

### 1. Configuration de PostgreSQL
Dans le fichier `.env`, configurez votre chaîne de connexion PostgreSQL :
```env
DATABASE_URL="postgresql://utilisateur:mot_de_passe@localhost:5432/batiprom_db?schema=public"
```

### 1 bis. Variables d'environnement obligatoires
```env
AUTH_SECRET="<chaîne aléatoire de 32+ caractères>"   # openssl rand -base64 48
NEXT_PUBLIC_SUPABASE_URL="..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."
```
En production, l'application refuse de démarrer les sessions sans `AUTH_SECRET`.

### 2. Déployer les tables sur PostgreSQL
Pour créer automatiquement les tables et relations dans votre base PostgreSQL :
```bash
npx prisma db push
```

### 2 bis. Authentification (mots de passe hachés côté serveur)
Exécutez **une fois** `prisma/MIGRATION_AUTH_CREDENTIALS.sql` dans l'éditeur SQL de Supabase
(crée les tables `user_credentials` et `rbac_matrix`, protégées par RLS ; la matrice des permissions est désormais partagée entre navigateurs). Les comptes existants n'ont pas encore de mot
de passe en base : définissez celui de votre administrateur avec
```bash
npm run set-password -- admin@exemple.dz "MotDePasseSolide2026"
```
puis réinitialisez les autres comptes depuis **Administration → Utilisateurs** (mot de passe
temporaire, changement obligatoire). Les mots de passe ne sont plus stockés dans le navigateur :
la connexion fonctionne depuis n'importe quel navigateur ou appareil.

### 3. Remplir avec les données démo (Seed)
```bash
npm run prisma:seed
```

### 4. Lancer le serveur de développement
```bash
npm run dev
```
L'application sera accessible sur [http://localhost:3000](http://localhost:3000).

### 5. Compiler pour la production
```bash
npm run build
npm run start
```
