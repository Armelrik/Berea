import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { formatRef, parseRef, type VerseRef } from '@berea/shared';
import { and, asc, between, eq, like, or, sql } from 'drizzle-orm';

import { normalizeText } from '../common/text';
import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { bibleBooks, bibleTranslations, bibleVerses } from '../db/schema';

export const DEFAULT_TRANSLATION = 'LSG';

@Injectable()
export class BibleService {
  constructor(@Inject(DB) private readonly db: Db) {}

  translations() {
    return this.db.select().from(bibleTranslations).orderBy(asc(bibleTranslations.id));
  }

  books() {
    return this.db.select().from(bibleBooks).orderBy(asc(bibleBooks.position));
  }

  private async servableTranslation(id: string) {
    const [t] = await this.db.select().from(bibleTranslations).where(eq(bibleTranslations.id, id));
    if (!t) throw new NotFoundException({ code: 'TRANSLATION_NOT_FOUND', message: `Traduction inconnue : ${id}.` });
    // Aucun texte servi sans droits vérifiés (§5.2, §13).
    if (t.license === 'pending')
      throw new NotFoundException({ code: 'TRANSLATION_UNAVAILABLE', message: `${t.shortName} n'est pas encore disponible : droits de diffusion en cours de validation.` });
    return t;
  }

  async chapter(translationId: string, bookId: string, chapter: number) {
    await this.servableTranslation(translationId);
    const [book] = await this.db.select().from(bibleBooks).where(eq(bibleBooks.id, bookId));
    if (!book || chapter < 1 || chapter > book.chapters) throw new NotFoundException({ code: 'CHAPTER_NOT_FOUND', message: 'Chapitre introuvable.' });
    const verses = await this.db
      .select({ verse: bibleVerses.verse, text: bibleVerses.text })
      .from(bibleVerses)
      .where(and(eq(bibleVerses.translationId, translationId), eq(bibleVerses.bookId, bookId), eq(bibleVerses.chapter, chapter)))
      .orderBy(asc(bibleVerses.verse));
    return { translation: translationId, book: { id: book.id, name: book.name }, chapter, verses, available: verses.length > 0 };
  }

  /** Recherche lexicale insensible aux accents ; une référence (« Jean 3:16 ») est aussi reconnue. */
  async search(q: string, translationId: string, limit: number) {
    await this.servableTranslation(translationId);
    const ref = parseRef(q);
    const needle = `%${normalizeText(q).replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    const rows = await this.db
      .select({ bookId: bibleVerses.bookId, chapter: bibleVerses.chapter, verse: bibleVerses.verse, text: bibleVerses.text, position: bibleBooks.position })
      .from(bibleVerses)
      .innerJoin(bibleBooks, eq(bibleBooks.id, bibleVerses.bookId))
      .where(and(eq(bibleVerses.translationId, translationId), like(bibleVerses.textNormalized, needle)))
      .orderBy(asc(bibleBooks.position), asc(bibleVerses.chapter), asc(bibleVerses.verse))
      .limit(limit);
    return {
      reference: ref ? { ...ref, label: formatRef(ref) } : null,
      results: rows.map(({ position: _p, ...r }) => ({ ...r, label: formatRef(r) })),
    };
  }

  /**
   * Vérifie que chaque référence pointe vers des versets réellement présents dans la base
   * (exigence IA §5.4 / §9 : « ne jamais inventer une référence »).
   */
  async verifyRefs(refs: VerseRef[], translationId = DEFAULT_TRANSLATION): Promise<{ valid: VerseRef[]; rejected: VerseRef[] }> {
    if (!refs.length) return { valid: [], rejected: [] };
    const conditions = refs.map((r) =>
      and(eq(bibleVerses.bookId, r.bookId), eq(bibleVerses.chapter, r.chapter), between(bibleVerses.verse, r.verse, r.verseEnd ?? r.verse)),
    );
    const rows = await this.db
      .select({ bookId: bibleVerses.bookId, chapter: bibleVerses.chapter, verse: bibleVerses.verse })
      .from(bibleVerses)
      .where(and(eq(bibleVerses.translationId, translationId), or(...conditions)));
    const present = new Set(rows.map((r) => `${r.bookId}.${r.chapter}.${r.verse}`));
    const valid: VerseRef[] = [];
    const rejected: VerseRef[] = [];
    for (const r of refs) {
      const end = r.verseEnd ?? r.verse;
      let ok = end >= r.verse && end - r.verse < 200;
      for (let v = r.verse; ok && v <= end; v++) ok = present.has(`${r.bookId}.${r.chapter}.${v}`);
      (ok ? valid : rejected).push(r);
    }
    return { valid, rejected };
  }

  async verifyText(input: string, translationId: string) {
    const ref = parseRef(input);
    if (!ref || ref.wholeChapter) return { input, valid: false, reference: null, verses: [] };
    const { valid } = await this.verifyRefs([ref], translationId);
    const verses = valid.length
      ? await this.db
          .select({ verse: bibleVerses.verse, text: bibleVerses.text })
          .from(bibleVerses)
          .where(
            and(
              eq(bibleVerses.translationId, translationId),
              eq(bibleVerses.bookId, ref.bookId),
              eq(bibleVerses.chapter, ref.chapter),
              between(bibleVerses.verse, ref.verse, ref.verseEnd ?? ref.verse),
            ),
          )
          .orderBy(asc(bibleVerses.verse))
      : [];
    return { input, valid: valid.length === 1, reference: { ...ref, label: formatRef(ref) }, verses };
  }

  async verseCount() {
    const [{ n }] = await this.db.select({ n: sql<number>`count(*)::int` }).from(bibleVerses);
    return n;
  }
}
