# BEREA

**Lire · Examiner · Comprendre · Vivre**

Plateforme d’étude biblique, de méditation, d’assistance IA et de communauté chrétienne.
Référence produit : *Cahier des charges fonctionnel & technique v3.0* (7 décembre 2026).

> « La technologie accompagne la recherche. Les Écritures demeurent au centre. »

## État du dépôt

Premier incrément (phase 1 « Cadrage & UX/UI » du cahier des charges) : un **prototype mobile testable**
qui met en œuvre la direction graphique validée (maquettes) et les parcours principaux, hors ligne.

| Élément | Statut |
| --- | --- |
| `apps/mobile` — application Expo (iOS, Android, Web) | ✅ prototype fonctionnel |
| `packages/shared` — types, corpus d’échantillon, contenus, assistant simulé | ✅ |
| `apps/web` — site public + application Web (Next.js) | ⏳ à venir |
| `apps/api` — API NestJS `/v1`, Neon PostgreSQL, Drizzle | ⏳ à venir |

## Démarrer

```bash
npm install                # à la racine (workspaces npm)
npm run mobile             # serveur Expo (QR code pour Expo Go / simulateurs)
npm run mobile:web         # version Web dans le navigateur
npm run typecheck          # vérification TypeScript de tous les paquets
npm run lint
```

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
  de diffusion ne sont pas validés (§13). Le prototype utilise un **échantillon Louis Segond 1910** (domaine public)
  — voir `packages/shared/src/bible/corpus-lsg.ts`. Les autres chapitres affichent un état vide explicite.
- **Assistant IA simulé** : réponses hors ligne pour quelques thèmes (Jean 1, Bérée, Psaume 23, Trinité, salut,
  baptême). Conformément au §9, l’application **n’appelle jamais un fournisseur de modèle** : définir
  `EXPO_PUBLIC_BEREA_API_URL` bascule sur `POST {API}/v1/ai/ask` (voir `apps/mobile/src/lib/assistant.ts`).
- **Données** : stockées localement (AsyncStorage). Pas encore de compte ni de synchronisation (à venir avec l’API).
- **Visuels** : illustrations vectorielles provisoires (`apps/mobile/src/components/Art.tsx`) en attendant la
  banque d’images définitive. Contenus éditoriaux (études, publications) **fictifs / à valider**.

## Structure

```
apps/mobile/
  src/app/            routes Expo Router
    (tabs)/           Accueil, Bible, Méditer, Assistant, Communauté
    etudes/ journal/ publication/  plans, memorisation, progression, parametres, compte
  src/components/     TopBar, Drawer, ModuleTile, Art, Logo, Sheet, ui
  src/lib/            store (persistance locale), assistant (client API / simulé), utilitaires
  src/theme/          palette §4.1 (#0B2850, #1769B0, #8CCBFA, #EAF4FD, #D6A64B, #172B4D)
packages/shared/src/
  types.ts            contrats de données partagés (préfigurent schémas & modèle Drizzle)
  bible/              catalogue des livres, corpus d’échantillon, analyse et vérification des références
  content/            méditation, études, communauté, plans de lecture
  assistant/          assistant simulé
```

## Prochaines étapes suggérées

1. Valider le périmètre MVP et l’édition KJF (droits de reproduction, stockage, recherche, affichage).
2. Socle `apps/api` (NestJS + Drizzle + Neon, OpenAPI `/v1`) et authentification ; brancher le client mobile.
3. `apps/web` (Next.js) avec la barre latérale rétractable desktop (§4.2), en réutilisant `packages/shared`.
4. Service IA (RAG pgvector, citations validées, quotas, streaming) derrière `/v1/ai`.
