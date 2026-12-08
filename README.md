# BEREA

**Lire · Examiner · Comprendre · Vivre**

Plateforme d’étude biblique, de méditation, d’assistance IA et de communauté chrétienne.
Référence produit : *Cahier des charges fonctionnel & technique v3.0* (7 décembre 2026).

> « La technologie accompagne la recherche. Les Écritures demeurent au centre. »

## État du dépôt

Incréments réalisés : un **prototype mobile testable** (direction graphique validée, parcours principaux)
et le **socle de l’API centrale** (phase 2), auquel l’application se connecte lorsqu’une URL d’API est définie.

| Élément | Statut |
| --- | --- |
| `apps/mobile` — application Expo (iOS, Android, Web) | ✅ prototype fonctionnel |
| `packages/shared` — types, corpus d’échantillon, contenus, assistant simulé | ✅ |
| `apps/web` — site public + application Web (Next.js) | ⏳ à venir |
| `apps/api` — API NestJS `/v1`, Drizzle, Neon PostgreSQL / PGlite | ✅ socle : auth, Bible, journal, IA, synchronisation, OpenAPI, tests e2e |

## Démarrer

```bash
npm install                # à la racine (workspaces npm)
npm run mobile             # serveur Expo (QR code pour Expo Go / simulateurs)
npm run mobile:web         # version Web dans le navigateur
npm run api                # API sur http://localhost:3000/v1 — documentation : /docs
npm run typecheck          # vérification TypeScript de tous les paquets
npm run lint
npm test                   # tests e2e de l'API (base PGlite en mémoire)
```

Pour connecter l’application à l’API : `EXPO_PUBLIC_BEREA_API_URL=http://localhost:3000 npm run mobile:web`
(sur téléphone, utiliser l’adresse IP de l’ordinateur). Sans cette variable, l’application reste entièrement hors ligne.

### Installer sur un iPhone (Mac + Xcode)

Prérequis : Xcode (App Store), CocoaPods (`brew install cocoapods`), Node 22, l’iPhone branché en USB avec le
mode développeur activé. Un identifiant Apple gratuit suffit (application valable 7 jours, à réinstaller ensuite).

```bash
npm install
cd apps/mobile
npm run ios:device        # compile en Release et installe sur l’iPhone choisi
```

L’application utilise l’API de production (`apps/mobile/.env`). Au premier lancement sur l’iPhone :
Réglages → Général → VPN et gestion de l’appareil → faire confiance au certificat du développeur.

## API centrale (`apps/api`)

- **NestJS**, préfixe versionné `/v1`, documentation **OpenAPI** sur `/docs` (contrat exporté dans `apps/api/openapi.json`
  via `npm run openapi`).
- **Base** : `DATABASE_URL` → PostgreSQL (une **branche Neon** par environnement) ; sinon **PGlite** embarqué
  (en mémoire, ou persistant avec `PGLITE_DIR`). Schéma **Drizzle** + migrations SQL versionnées (`apps/api/drizzle`),
  appliquées au démarrage (désactivable : `DB_AUTO_MIGRATE=false`, puis `npm run db:migrate`).
- **Validation** par les schémas zod partagés (`packages/shared/src/schemas.ts`), **erreurs normalisées**
  `{ error: { code, message, details?, requestId } }`, identifiant de corrélation `x-request-id`, limitation de débit.
- **Auth** : e-mail / mot de passe (scrypt), jetons de session opaques stockés hachés, déconnexion de tous les
  appareils, export des données et suppression du compte (cascade).
- **Bible** : **Louis Segond 1910 intégrale** (66 livres, 31 170 versets, domaine public, source
  [eBible.org](https://ebible.org/details.php?id=fraLSG), fichier `apps/api/data/lsg1910.json`), importée en base au
  démarrage si des versets manquent. Traductions (statut des droits), livres, chapitres, recherche sans accents ni
  distinction d’apostrophes, vérification de références. Aucun texte servi pour une traduction dont les droits sont
  « en cours » (KJF).
- **Journal privé** : CRUD paginé avec recherche, filtré par propriétaire côté serveur (une entrée d’autrui répond 404).
- **Synchronisation hors ligne d’abord** (`POST /v1/sync`) du journal et des méditations : l’appareil envoie ses
  modifications et reçoit celles du serveur depuis un **curseur** (séquence `sync_seq`, indépendante des horloges).
  « La dernière modification gagne » sur `updatedAt` ; la version retenue est renvoyée en cas de conflit. Les
  suppressions voyagent en **pierres tombales** vidées de leur contenu. L’API REST du journal et la synchronisation
  partagent les mêmes données.
- **IA** : abstraction fournisseur (`AiProvider`) avec `mock` (hors ligne) et **`groq`** (modèle par défaut
  `openai/gpt-oss-120b`, réponse JSON validée). Avant chaque appel, l’API **récupère les passages pertinents dans la
  base** (références citées dans la question + recherche par mots-clés élargie au contexte) : ce sont les seules
  sources que le modèle peut citer, par identifiant ; toute autre référence est écartée, puis tout est **revérifié
  contre la base** avant renvoi. Consigne système versionnée (`src/ai/groq.ts`) : pas d’autorité divine, texte /
  contexte / interprétations / limites séparés, incertitude explicite, résistance aux injections.
  Quotas quotidiens (membres / visiteurs), conversations persistantes pour les membres, suivi d’usage et de tokens
  sans conserver le texte des questions (`ai_usage`). En local derrière un proxy, lancer Node avec `NODE_USE_ENV_PROXY=1`.

**Neon** : projet `berea` (`long-band-68078649`, région `aws-eu-central-1`, PostgreSQL 17), branches `prod`,
`preprod` et `dev` (rôle `berea_app`, base `berea`). Les URL de connexion se récupèrent dans la console Neon et ne
sont jamais versionnées. Pour initialiser une branche : `DATABASE_URL=… npm run db:migrate` (le schéma est aussi
appliqué automatiquement au démarrage de l’API).

**Application Web** : projet Vercel `berea-app` (racine `apps/mobile`, export Web d’Expo, connecté à l’API de
production) → **https://berea-app-one.vercel.app**.

**Déploiement** : projet Vercel `berea-api` (racine `apps/api`, relié au dépôt GitHub) →
**https://berea-api-chi.vercel.app/v1** (documentation : `/docs`). L’API y tourne en fonction serverless
(`api/index.mjs` → `dist/serverless.mjs`, bundle ESM autonome, région `fra1` au plus près de Neon) sur la branche Neon `prod` via le pooler de connexions ;
les migrations s’appliquent au démarrage à froid. Variables définies dans Vercel : `DATABASE_URL` (sensible),
`AI_PROVIDER`, `GROQ_MODEL`, quotas — `GROQ_API_KEY` à ajouter dans Vercel pour activer Groq.
Pour brancher l’application : `EXPO_PUBLIC_BEREA_API_URL=https://berea-api-chi.vercel.app`.

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL / Neon ; vide = PGlite |
| `PGLITE_DIR` | dossier de persistance PGlite (dev) |
| `PORT` | port HTTP (3000) |
| `AI_PROVIDER` | `mock` ou `groq` |
| `GROQ_API_KEY` / `GROQ_MODEL` | clé Groq (serveur uniquement) / modèle (`openai/gpt-oss-120b`) |
| `AI_DAILY_QUOTA` / `AI_ANON_DAILY_QUOTA` | quotas quotidiens membres (30) / visiteurs (10) |
| `SESSION_DAYS` | durée des sessions (30) |
| `CORS_ORIGINS` | origines autorisées, séparées par des virgules (vide = toutes, dev) |

## Ce que contient le prototype mobile

- **Accueil** : en-tête illustré, verset du jour, lecture du jour (plan actif), tuiles verticales des modules
  (2 colonnes sur smartphone, 3 si la largeur le permet), progression du plan de lecture.
- **Navigation** : barre inférieure à cinq accès (Accueil, Bible, Méditer, Assistant, Communauté) et menu
  latéral coulissant donnant accès à toute l’arborescence (§4.3–4.4).
- **Bible** : sélection livre / chapitre (66 livres), chapitre précédent / suivant, taille du texte,
  recherche par référence (« Jean 3:16 ») ou par mot, sélection de versets → surligner (4 couleurs), note,
  favori, partager, méditer, demander à l’IA, mémoriser.
- **Méditation guidée** en 5 étapes (observation → application), suggestions de l’assistant étiquetées
  comme telles, brouillon enregistré automatiquement, reprise, historique, ajout au journal.
- **Assistant IA** : modes (expliquer, thème, références croisées, comparer, examiner, question personnelle),
  réponses structurées (texte / contexte / interprétations / limites), niveau de certitude, références
  **vérifiées contre le corpus**, affichage progressif, conversations persistantes.
- **Études doctrinales** : question, définitions, contexte, positions, arguments et contre-arguments
  qualifiés (texte explicite / déduction / tradition), synthèse, questions ouvertes, favoris.
- **Communauté** : témoignages, discussions, Q&R, filtres (dont Dialogue Bible & Coran), publication
  (nom public / pseudonyme / anonyme), réactions, commentaires, signalement avec masquage préventif.
- **Journal personnel** privé : notes, prières, réflexions, méditations ; tags, versets liés, recherche, export.
- **Plans de lecture** (Bible en 1 an, Évangiles en 30 jours, Psaumes en 50 jours), **mémorisation**
  (masquage progressif + répétition espacée), **progression** personnelle sans classement,
  **paramètres** (confort de lecture, rappels, export / effacement des données) et **compte**
  (aucun champ confessionnel).

## Choix et limites assumés

- **Texte biblique** : la traduction cible **KJF n’est pas intégrée** tant que son édition exacte et ses droits
  de diffusion ne sont pas validés (§13). La **Louis Segond 1910 intégrale** est servie par l’API ; l’application
  conserve chaque chapitre lu pour la lecture hors ligne (`apps/mobile/src/lib/bible.ts`). Sans API, elle se rabat
  sur un échantillon embarqué (`packages/shared/src/bible/corpus-lsg.ts`).
- **Assistant IA** : simulé hors ligne (quelques thèmes) sans API ; réel via Groq avec l’API. La qualité dépend du
  recherche des passages : elle est lexicale (mots-clés), pas encore sémantique (pgvector). L’offre gratuite de Groq
  limite les tokens par minute (environ 2 à 3 questions par minute au total) : au-delà, l’assistant répond « très
  sollicité » (`AI_BUSY`). Pas encore de streaming. Conformément au §9, l’application **n’appelle jamais un fournisseur de modèle** : définir
  `EXPO_PUBLIC_BEREA_API_URL` bascule sur `POST {API}/v1/ai/ask` (voir `apps/mobile/src/lib/assistant.ts`).
- **Données** : stockées localement (AsyncStorage), source de vérité sur l’appareil. Avec un compte, le **journal** et
  les **méditations** se synchronisent automatiquement (connexion, retour au premier plan, quelques secondes après une
  modification) et à la demande depuis « Mon compte » (`apps/mobile/src/lib/sync.tsx`, logique pure dans
  `sync-core.ts`). À la première connexion, le contenu local rejoint le compte ; après une déconnexion, il reste sur
  l’appareil. Surlignages, favoris, plans et mémorisation ne sont pas encore synchronisés. La réponse de
  synchronisation n’est pas encore paginée (adapté à des volumes personnels).
- **Visuels** : illustrations vectorielles provisoires (`apps/mobile/src/components/Art.tsx`) en attendant la
  banque d’images définitive. Contenus éditoriaux (études, publications) **fictifs / à valider**.

## Structure

```
apps/api/
  src/auth/ bible/ journal/ sync/ ai/ health/   modules NestJS
  src/db/             schéma Drizzle, client Neon/PGlite, migrations, données de référence
  src/common/         configuration, validation zod, format d'erreur, corrélation
  drizzle/            migrations SQL versionnées
  test/               tests e2e (supertest + PGlite)
apps/mobile/
  src/app/            routes Expo Router
    (tabs)/           Accueil, Bible, Méditer, Assistant, Communauté
    etudes/ journal/ publication/  plans, memorisation, progression, parametres, compte
  src/components/     TopBar, Drawer, ModuleTile, Art, Logo, Sheet, ui
  src/lib/            store (persistance locale), session, sync, assistant (client API / simulé), utilitaires
  src/theme/          palette §4.1 (#0B2850, #1769B0, #8CCBFA, #EAF4FD, #D6A64B, #172B4D)
packages/shared/src/
  types.ts            contrats de données partagés (préfigurent schémas & modèle Drizzle)
  bible/              catalogue des livres, corpus d’échantillon, analyse et vérification des références
  content/            méditation, études, communauté, plans de lecture
  assistant/          assistant simulé
```

## Prochaines étapes suggérées

1. Valider le périmètre MVP et l’édition KJF (droits de reproduction, stockage, recherche, affichage).
2. Ajouter `GROQ_API_KEY` dans Vercel, restreindre `CORS_ORIGINS`, environnements preview → branche Neon `preprod`.
3. Étendre la synchronisation aux surlignages, favoris, notes, plans et mémorisation ; paginer la réponse.
4. IA : corpus LSG complet, recherche sémantique pgvector, streaming SSE, jeu d’évaluation anti-hallucination.
5. `apps/web` (Next.js) avec la barre latérale rétractable desktop (§4.2), en réutilisant `packages/shared`.
