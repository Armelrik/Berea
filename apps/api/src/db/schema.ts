import type { AssistantAnswer, MeditationStepId, VerseRef } from '@berea/shared';
import { sql } from 'drizzle-orm';
import { bigint, index, integer, jsonb, pgSequence, pgTable, serial, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

/**
 * Modèle de données — sous-ensemble MVP du cahier des charges §10.
 * Identité, Bible, Journal, IA. Les autres domaines suivront (méditation, communauté, parcours…).
 */

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

/* ---------- Identité ---------- */

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name'),
  // Aucune donnée religieuse : pas de champ confession / appartenance (§3, §5.1).
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const userSessions = pgTable(
  'user_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** SHA-256 du jeton : le jeton en clair n'est jamais stocké. */
    tokenHash: text('token_hash').notNull().unique(),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [index('user_sessions_user_idx').on(t.userId)],
);

/* ---------- Bible ---------- */

export const bibleTranslations = pgTable('bible_translations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  /** public-domain | licensed | pending — aucun texte servi si "pending". */
  license: text('license').notNull(),
  note: text('note'),
});

export const bibleBooks = pgTable('bible_books', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  abbr: text('abbr').notNull(),
  testament: text('testament').notNull(),
  chapters: integer('chapters').notNull(),
  position: integer('position').notNull(),
});

export const bibleVerses = pgTable(
  'bible_verses',
  {
    id: serial('id').primaryKey(),
    translationId: text('translation_id')
      .notNull()
      .references(() => bibleTranslations.id),
    bookId: text('book_id')
      .notNull()
      .references(() => bibleBooks.id),
    chapter: integer('chapter').notNull(),
    verse: integer('verse').notNull(),
    text: text('text').notNull(),
    /** Texte sans accents, en minuscules, pour la recherche lexicale (pgvector viendra en complément). */
    textNormalized: text('text_normalized').notNull(),
  },
  (t) => [
    uniqueIndex('bible_verses_ref_uq').on(t.translationId, t.bookId, t.chapter, t.verse),
    index('bible_verses_chapter_idx').on(t.translationId, t.bookId, t.chapter),
  ],
);

/* ---------- Synchronisation ---------- */

/** Séquence globale de modifications : sert de curseur de synchronisation (indépendant des horloges). */
export const syncSeq = pgSequence('sync_seq');
const changeSeq = () =>
  bigint('change_seq', { mode: 'number' })
    .notNull()
    .default(sql`nextval('sync_seq')`);
export const nextChangeSeq = sql`nextval('sync_seq')`;

/* ---------- Journal (privé) ---------- */

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    title: text('title').notNull().default(''),
    body: text('body').notNull().default(''),
    tags: text('tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    references: jsonb('references').$type<VerseRef[]>().notNull().default([]),
    /** Identifiant généré par l'appareil (clé de synchronisation). */
    clientId: text('client_id').notNull(),
    /** Pierre tombale : l'entrée supprimée est vidée de son contenu mais conservée pour la synchronisation. */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    changeSeq: changeSeq(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('journal_entries_user_idx').on(t.userId, t.updatedAt),
    uniqueIndex('journal_entries_client_uq').on(t.userId, t.clientId),
    index('journal_entries_seq_idx').on(t.userId, t.changeSeq),
  ],
);

/* ---------- Méditation ---------- */

export const meditations = pgTable(
  'meditations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientId: text('client_id').notNull(),
    passage: jsonb('passage').$type<VerseRef | null>(),
    answers: jsonb('answers').$type<Partial<Record<MeditationStepId, string>>>().notNull().default({}),
    references: jsonb('references').$type<VerseRef[]>().notNull().default([]),
    tags: text('tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: text('status').notNull().default('draft'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    changeSeq: changeSeq(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('meditations_client_uq').on(t.userId, t.clientId), index('meditations_seq_idx').on(t.userId, t.changeSeq)],
);

/* ---------- IA ---------- */

export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Identifiant fourni par le client (permet la reprise depuis l'appareil). */
    clientId: text('client_id'),
    title: text('title').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('ai_conversations_client_uq').on(t.userId, t.clientId)],
);

export const aiMessages = pgTable(
  'ai_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    text: text('text').notNull(),
    mode: text('mode'),
    answer: jsonb('answer').$type<AssistantAnswer>(),
    createdAt: createdAt(),
  },
  (t) => [index('ai_messages_conversation_idx').on(t.conversationId, t.createdAt)],
);

/**
 * Suivi d'usage et de coût (§9 « Données IA à suivre »). Ne contient pas le texte des questions :
 * minimisation des contenus privés.
 */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: serial('id').primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    /** Clé de quota : "user:<id>" ou "ip:<hash>" pour les visiteurs. */
    quotaKey: text('quota_key').notNull(),
    mode: text('mode').notNull(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    promptVersion: text('prompt_version').notNull(),
    latencyMs: integer('latency_ms').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    referencesReturned: integer('references_returned').notNull().default(0),
    referencesRejected: integer('references_rejected').notNull().default(0),
    status: text('status').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('ai_usage_quota_idx').on(t.quotaKey, t.createdAt)],
);
