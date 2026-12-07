import { z } from 'zod';

/**
 * Schémas de validation partagés (cahier des charges §7 : « contrats de données partagés
 * entre les applications via types et schémas de validation »).
 */

export const verseRefSchema = z.object({
  bookId: z.string().min(2).max(4),
  chapter: z.number().int().min(1).max(150),
  verse: z.number().int().min(1).max(200),
  verseEnd: z.number().int().min(1).max(200).optional(),
});

export const registerSchema = z.object({
  email: z.email().max(254).transform((e) => e.toLowerCase()),
  password: z.string().min(10, 'Au moins 10 caractères.').max(200),
  displayName: z.string().trim().min(1).max(40).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
});

export const journalKindSchema = z.enum(['note', 'priere', 'reflexion', 'meditation']);

export const journalEntryInputSchema = z.object({
  kind: journalKindSchema.default('note'),
  title: z.string().trim().max(200).default(''),
  body: z.string().max(50_000).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  references: z.array(verseRefSchema).max(50).default([]),
});
export type JournalEntryInput = z.infer<typeof journalEntryInputSchema>;

/** Mise à jour partielle : aucun défaut, pour ne jamais écraser un champ non fourni. */
export const journalEntryPatchSchema = z
  .object({
    kind: journalKindSchema,
    title: z.string().trim().max(200),
    body: z.string().max(50_000),
    tags: z.array(z.string().trim().min(1).max(40)).max(20),
    references: z.array(verseRefSchema).max(50),
  })
  .partial();

export const assistantModeSchema = z.enum(['expliquer', 'theme', 'references', 'comparer', 'examiner', 'personnel']);

export const aiAskSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  mode: assistantModeSchema.default('expliquer'),
  conversationId: z.string().max(64).optional(),
});
export type AiAskInput = z.infer<typeof aiAskSchema>;

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const bibleSearchSchema = z.object({
  q: z.string().trim().min(2).max(100),
  translation: z.string().default('LSG'),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

/** Format d'erreur standardisé de l'API (§7). */
export interface ApiError {
  error: { code: string; message: string; details?: unknown; requestId?: string };
}

export interface Page<T> {
  data: T[];
  page: { limit: number; offset: number; total: number };
}

/* ---------- Synchronisation (hors ligne d'abord) ---------- */

const isoDate = z.iso.datetime({ offset: true });
const syncMeta = {
  /** Identifiant généré par l'appareil : clé de synchronisation. */
  id: z.string().min(1).max(64),
  createdAt: isoDate,
  updatedAt: isoDate,
  /** Vrai pour une suppression (pierre tombale). */
  deleted: z.boolean().optional(),
};

export const syncJournalChangeSchema = z.object({
  ...syncMeta,
  kind: journalKindSchema.default('note'),
  title: z.string().max(200).default(''),
  body: z.string().max(50_000).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  references: z.array(verseRefSchema).max(50).default([]),
});

export const meditationStepIdSchema = z.enum(['observation', 'comprehension', 'interpretation', 'reflexion', 'application']);

export const syncMeditationChangeSchema = z.object({
  ...syncMeta,
  passage: verseRefSchema.nullable().default(null),
  answers: z.partialRecord(meditationStepIdSchema, z.string().max(20_000)).default({}),
  references: z.array(verseRefSchema).max(50).default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  status: z.enum(['draft', 'completed']).default('draft'),
});

export const syncRequestSchema = z.object({
  /** Curseur renvoyé par la synchronisation précédente (absent la première fois). */
  cursor: z.string().max(64).optional(),
  journal: z.array(syncJournalChangeSchema).max(500).default([]),
  meditations: z.array(syncMeditationChangeSchema).max(500).default([]),
});

export type SyncJournalChange = z.output<typeof syncJournalChangeSchema>;
export type SyncMeditationChange = z.output<typeof syncMeditationChangeSchema>;
export type SyncRequest = z.input<typeof syncRequestSchema>;

export interface SyncResponse {
  /** À renvoyer lors de la prochaine synchronisation. */
  cursor: string;
  /** Enregistrements modifiés côté serveur depuis le curseur, et versions retenues en cas de conflit. */
  journal: SyncJournalChange[];
  meditations: SyncMeditationChange[];
  stats: { applied: number; rejected: number };
}
