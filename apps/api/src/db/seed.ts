import { BOOKS, TRANSLATIONS } from '@berea/shared';
import { and, count, eq, sql } from 'drizzle-orm';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { normalizeText } from '../common/text';
import type { Db } from './client';
import { bibleBooks, bibleTranslations, bibleVerses } from './schema';

/**
 * Données de référence : traductions, livres et textes intégraux — Louis Segond 1910 (domaine public,
 * eBible.org, `data/lsg1910.json`) et King James Française (`data/kjf.json`). Idempotent : un corpus
 * n'est (ré)importé que s'il lui manque des versets, par lots, en remplaçant d'éventuels versets plus anciens.
 */

interface Corpus {
  meta: { id: string; name: string; license: string; source: string; verses: number };
  /** books[livre][chapitre - 1][verset - 1] = texte */
  books: Record<string, (string | null)[][]>;
}

/** Corpus embarqués. `verses` permet de vérifier l'import sans relire le fichier à chaque démarrage. */
export const CORPORA = [
  { id: 'LSG', file: 'lsg1910.json', verses: 31170 },
  { id: 'KJF', file: 'kjf.json', verses: 31102 },
] as const;

const BATCH = 1000;

function corpusFile(file: string): string {
  const candidates = [resolve(__dirname, '../data', file), resolve(__dirname, '../../data', file), resolve(process.cwd(), 'data', file)];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error(`Corpus ${file} introuvable (cherché : ${candidates.join(', ')})`);
  return found;
}

/** Lit le fichier d'un corpus (environ 4 Mo). */
export function loadCorpus(id: string = 'LSG'): Corpus {
  const c = CORPORA.find((x) => x.id === id);
  if (!c) throw new Error(`Corpus inconnu : ${id}`);
  return JSON.parse(readFileSync(corpusFile(c.file), 'utf8')) as Corpus;
}

export async function seedReferenceData(db: Db, opts: { log?: (m: string) => void } = {}): Promise<{ verses: number; imported: number }> {
  await db
    .insert(bibleTranslations)
    .values(TRANSLATIONS.map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, license: t.license, note: t.note ?? null })))
    .onConflictDoUpdate({
      target: bibleTranslations.id,
      set: { name: sql`excluded.name`, shortName: sql`excluded.short_name`, license: sql`excluded.license`, note: sql`excluded.note` },
    });

  await db
    .insert(bibleBooks)
    .values(BOOKS.map((b, i) => ({ id: b.id, name: b.name, abbr: b.abbr, testament: b.testament, chapters: b.chapters, position: i + 1 })))
    .onConflictDoNothing();

  let verses = 0;
  let imported = 0;
  for (const c of CORPORA) {
    const r = await seedCorpus(db, c.id, c.verses, opts);
    verses += r.verses;
    imported += r.imported;
  }
  return { verses, imported };
}

async function seedCorpus(db: Db, translationId: string, expected: number, opts: { log?: (m: string) => void }): Promise<{ verses: number; imported: number }> {
  const countVerses = async () => (await db.select({ n: count() }).from(bibleVerses).where(eq(bibleVerses.translationId, translationId)))[0].n;
  // Vérification d'un verset caractéristique du texte intégral (apostrophe typographique), en plus du total.
  const [marker] = await db
    .select({ text: bibleVerses.text })
    .from(bibleVerses)
    .where(and(eq(bibleVerses.translationId, translationId), eq(bibleVerses.bookId, 'GEN'), eq(bibleVerses.chapter, 1), eq(bibleVerses.verse, 2)));
  let present = await countVerses();
  let imported = 0;

  if (present < expected || !marker?.text.includes('’')) {
    const corpus = loadCorpus(translationId);
    opts.log?.(`Import du corpus ${translationId} : ${present}/${corpus.meta.verses} versets présents…`);
    let batch: (typeof bibleVerses.$inferInsert)[] = [];
    const flush = async () => {
      if (!batch.length) return;
      await db
        .insert(bibleVerses)
        .values(batch)
        .onConflictDoUpdate({
          target: [bibleVerses.translationId, bibleVerses.bookId, bibleVerses.chapter, bibleVerses.verse],
          set: { text: sql`excluded.text`, textNormalized: sql`excluded.text_normalized` },
        });
      imported += batch.length;
      batch = [];
    };
    for (const [bookId, chapters] of Object.entries(corpus.books)) {
      for (let c = 0; c < chapters.length; c++) {
        for (let v = 0; v < chapters[c].length; v++) {
          const text = chapters[c][v];
          if (!text) continue;
          batch.push({ translationId, bookId, chapter: c + 1, verse: v + 1, text, textNormalized: normalizeText(text) });
          if (batch.length >= BATCH) await flush();
        }
      }
    }
    await flush();
    present = await countVerses();
    opts.log?.(`Corpus ${translationId} importé : ${present} versets.`);
  }
  return { verses: present, imported };
}
