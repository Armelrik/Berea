import { availableChapters, BOOKS, getChapter, TRANSLATIONS } from '@berea/shared';
import { count } from 'drizzle-orm';

import { normalizeText } from '../common/text';
import type { Db } from './client';
import { bibleBooks, bibleTranslations, bibleVerses } from './schema';

/**
 * Données de référence : traductions, livres et échantillon LSG 1910 (domaine public).
 * Idempotent. Le corpus complet sera importé par un script dédié une fois les droits validés.
 */
export async function seedReferenceData(db: Db): Promise<{ verses: number }> {
  await db
    .insert(bibleTranslations)
    .values(TRANSLATIONS.map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, license: t.license, note: t.note ?? null })))
    .onConflictDoNothing();

  await db
    .insert(bibleBooks)
    .values(BOOKS.map((b, i) => ({ id: b.id, name: b.name, abbr: b.abbr, testament: b.testament, chapters: b.chapters, position: i + 1 })))
    .onConflictDoNothing();

  const rows = availableChapters().flatMap(({ bookId, chapter }) =>
    getChapter(bookId, chapter)!.verses.map((v) => ({
      translationId: 'LSG',
      bookId,
      chapter,
      verse: v.verse,
      text: v.text,
      textNormalized: normalizeText(v.text),
    })),
  );
  await db.insert(bibleVerses).values(rows).onConflictDoNothing();

  const [{ n }] = await db.select({ n: count() }).from(bibleVerses);
  return { verses: n };
}
