/**
 * Contrats de données partagés entre les applications BEREA (mobile, web, API).
 * Ils préfigurent les schémas de validation et le modèle Drizzle (cf. cahier des charges §7 et §10).
 */

export type Testament = 'AT' | 'NT';

export interface BibleBook {
  /** Code stable (inspiré OSIS), ex. "JHN". */
  id: string;
  name: string;
  abbr: string;
  testament: Testament;
  chapters: number;
}

export interface BibleTranslation {
  id: string;
  name: string;
  shortName: string;
  /** Statut des droits de diffusion — aucun texte n'est affiché sans droits vérifiés. */
  license: 'public-domain' | 'licensed' | 'pending';
  note?: string;
}

export interface VerseRef {
  bookId: string;
  chapter: number;
  verse: number;
  /** Verset de fin pour une plage (inclus). */
  verseEnd?: number;
}

export interface Verse {
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface ChapterText {
  bookId: string;
  chapter: number;
  verses: Verse[];
  /** Vrai si l'échantillon ne contient qu'une partie du chapitre. */
  partial: boolean;
}

/* ---------- Lecture ---------- */

export type HighlightColor = 'yellow' | 'blue' | 'green' | 'rose';

export interface Highlight {
  key: string; // "JHN.1.2"
  color: HighlightColor;
  createdAt: string;
}

export interface VerseNote {
  key: string;
  text: string;
  updatedAt: string;
}

/* ---------- Méditation ---------- */

export type MeditationStepId =
  | 'observation'
  | 'comprehension'
  | 'interpretation'
  | 'reflexion'
  | 'application';

export interface MeditationStepDef {
  id: MeditationStepId;
  index: number;
  title: string;
  question: string;
  prompts: string[];
}

export interface Meditation {
  id: string;
  passage: VerseRef;
  answers: Partial<Record<MeditationStepId, string>>;
  references: VerseRef[];
  tags: string[];
  status: 'draft' | 'completed';
  createdAt: string;
  updatedAt: string;
}

/* ---------- Assistant IA ---------- */

export type AssistantMode =
  | 'expliquer'
  | 'theme'
  | 'references'
  | 'comparer'
  | 'examiner'
  | 'personnel';

export interface AssistantSection {
  kind: 'texte' | 'contexte' | 'faits' | 'interpretations' | 'objections' | 'limites' | 'pistes';
  title: string;
  body: string[];
}

export interface AssistantAnswer {
  summary: string;
  sections: AssistantSection[];
  /** Références vérifiées contre le corpus disponible. */
  references: VerseRef[];
  /** Niveau de certitude global exprimé par l'assistant. */
  certainty: 'texte-explicite' | 'debattu' | 'incertain';
  /** Métadonnées renvoyées par l'API (fournisseur, quota) — absentes en mode simulé local. */
  meta?: { provider: string; model: string; quota?: { limit: number; used: number; remaining: number } };
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  answer?: AssistantAnswer;
  mode?: AssistantMode;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  messages: AiMessage[];
  createdAt: string;
  updatedAt: string;
}

/* ---------- Études doctrinales ---------- */

export interface DoctrinalPosition {
  tradition: string;
  summary: string;
}

export interface DoctrinalArgument {
  claim: string;
  references: VerseRef[];
  /** Nature de l'élément : texte explicite, déduction ou tradition. */
  nature: 'explicite' | 'deduction' | 'tradition';
}

export interface DoctrinalStudy {
  id: string;
  title: string;
  subtitle: string;
  icon: 'trinity' | 'cross' | 'book' | 'water' | 'scroll';
  question: string;
  definitions: { term: string; definition: string }[];
  context: string[];
  positions: DoctrinalPosition[];
  arguments: DoctrinalArgument[];
  counterArguments: DoctrinalArgument[];
  /** Références à d'autres corpus (ex. Coran) — citées par référence uniquement. */
  externalReferences?: { label: string; note: string }[];
  synthesis: string;
  openQuestions: string[];
}

/* ---------- Communauté ---------- */

export type CommunityCategory =
  | 'temoignage'
  | 'rencontre-jesus'
  | 'parcours-foi'
  | 'priere'
  | 'transformation'
  | 'vie-chretienne'
  | 'decouverte'
  | 'question'
  | 'bible-coran';

export type CommunityKind = 'temoignage' | 'discussion' | 'question';

export type Visibility = 'public' | 'pseudonyme' | 'anonyme';

export interface CommunityComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  kind: CommunityKind;
  category: CommunityCategory;
  title: string;
  excerpt: string;
  body: string[];
  author: string;
  visibility: Visibility;
  references: VerseRef[];
  externalReferences?: string[];
  tags: string[];
  reactions: number;
  comments: CommunityComment[];
  createdAt: string;
  art: ArtVariant;
}

/* ---------- Journal ---------- */

export type JournalKind = 'note' | 'priere' | 'reflexion' | 'meditation';

export interface JournalEntry {
  id: string;
  kind: JournalKind;
  title: string;
  body: string;
  tags: string[];
  references: VerseRef[];
  createdAt: string;
  updatedAt: string;
}

/* ---------- Parcours ---------- */

export interface ReadingPlanDay {
  day: number;
  readings: { bookId: string; chapter: number }[];
}

export interface ReadingPlan {
  id: string;
  title: string;
  description: string;
  days: ReadingPlanDay[];
}

export interface MemorizationCard {
  key: string; // référence du verset
  ref: VerseRef;
  /** Boîte de Leitner (0 → 5). */
  box: number;
  nextReview: string;
  addedAt: string;
}

/* ---------- Visuels ---------- */

export type ArtVariant =
  | 'sunrise'
  | 'path'
  | 'network'
  | 'columns'
  | 'people'
  | 'desk'
  | 'mosque'
  | 'open-arms'
  | 'book';
