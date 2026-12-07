import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { formatRef, parseRef, type VerseRef } from '@berea/shared';
import { and, asc, between, eq, like, or, sql } from 'drizzle-orm';

import { normalizeText } from '../common/text';
import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { bibleBooks, bibleTranslations, bibleVerses } from '../db/schema';

export const DEFAULT_TRANSLATION = 'LSG';

export interface Passage {
  ref: VerseRef;
  /** Identifiant stable transmis au modèle : « JHN.3.16 » ou « JHN.3.16-17 ». */
  id: string;
  label: string;
  text: string;
}

/** Mots vides ignorés pour la recherche de passages (après normalisation). */
const STOPWORDS = new Set(
  'alors aussi autre avec avoir bible cela celle celui cette comme dans dire donc elle elles encore entre etait etre faire fait leur leurs mais meme nous notre parce pour pourquoi quand quel quelle quels quelles qu est que qui sans selon sont sous suis tout tous toute toutes tres votre vous dieu explique expliquer passage verset versets texte signifie veut'.split(' '),
);

const passageId = (r: VerseRef) => `${r.bookId}.${r.chapter}.${r.verse}${r.verseEnd && r.verseEnd !== r.verse ? `-${r.verseEnd}` : ''}`;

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
   * Récupération des passages pertinents pour l'assistant (RAG lexical, en attendant pgvector) :
   * références citées explicitement dans la question, puis versets contenant ses mots-clés.
   * Seuls des textes présents dans la base sont transmis au modèle.
   */
  async retrieve(question: string, limit = 12, translationId = DEFAULT_TRANSLATION): Promise<Passage[]> {
    const out: Passage[] = [];
    const seen = new Set<string>();
    const add = (ref: VerseRef, verses: { verse: number; text: string }[]) => {
      if (!verses.length) return;
      const r = { ...ref, verse: verses[0].verse, verseEnd: verses.length > 1 ? verses[verses.length - 1].verse : undefined };
      const id = passageId(r);
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ ref: r, id, label: formatRef(r), text: verses.map((v) => (verses.length > 1 ? `${v.verse} ${v.text}` : v.text)).join(' ') });
    };

    // 1. Références explicites (« Jean 3:16 », « Actes 17.10-12 », « Psaume 23 »).
    const refPattern = /([1-3]\s?)?[A-Za-zÀ-ÿ]{2,}\.?\s+\d{1,3}(?:\s*[:.,]\s*\d{1,3}(?:\s*[-–]\s*\d{1,3})?)?/g;
    let rest = question;
    for (const m of question.matchAll(refPattern)) {
      const ref = parseRef(m[0]);
      if (!ref) continue;
      // Les mots de la référence (« Romains ») ne doivent pas servir de mots-clés.
      rest = rest.replace(m[0], ' ');
      const from = ref.wholeChapter ? 1 : ref.verse;
      const to = ref.wholeChapter ? 200 : (ref.verseEnd ?? ref.verse);
      const verses = await this.db
        .select({ verse: bibleVerses.verse, text: bibleVerses.text })
        .from(bibleVerses)
        .where(
          and(
            eq(bibleVerses.translationId, translationId),
            eq(bibleVerses.bookId, ref.bookId),
            eq(bibleVerses.chapter, ref.chapter),
            between(bibleVerses.verse, from, Math.min(to, from + 30)),
          ),
        )
        .orderBy(asc(bibleVerses.verse));
      add(ref, verses);
    }

    // 2. Mots-clés : versets classés par nombre de mots-clés présents.
    const words = [...new Set(normalizeText(rest).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOPWORDS.has(w)))].slice(0, 8);
    // Une question sur un passage précis garde peu de passages annexes, pour ne pas diluer le contexte.
    const keywordLimit = out.length ? 3 : 6;
    if (words.length && out.length < limit) {
      // Racine courte pour tolérer pluriels et conjugaisons simples (« examinaient » / « examiner »).
      const stems = words.map((w) => (w.length > 6 ? w.slice(0, w.length - 2) : w));
      const score = sql<number>`(${sql.join(
        stems.map((st) => sql`(case when ${bibleVerses.textNormalized} like ${`%${st}%`} then 1 else 0 end)`),
        sql` + `,
      )})`;
      const rows = await this.db
        .select({ bookId: bibleVerses.bookId, chapter: bibleVerses.chapter, verse: bibleVerses.verse, text: bibleVerses.text, score })
        .from(bibleVerses)
        .innerJoin(bibleBooks, eq(bibleBooks.id, bibleVerses.bookId))
        .where(and(eq(bibleVerses.translationId, translationId), or(...stems.map((st) => like(bibleVerses.textNormalized, `%${st}%`)))))
        // Plus de mots-clés d'abord ; à égalité, versets courts (mot-clé plus central), puis ordre canonique.
        .orderBy(sql`5 desc`, sql`length(${bibleVerses.text}) asc`, asc(bibleBooks.position), asc(bibleVerses.chapter), asc(bibleVerses.verse))
        .limit(limit);
      // Chaque verset trouvé est élargi à son voisinage (±2 versets) : le sens dépend du contexte.
      const covered = new Set<string>();
      for (const r of rows.slice(0, keywordLimit)) {
        if (covered.has(`${r.bookId}.${r.chapter}.${r.verse}`)) continue;
        const verses = await this.db
          .select({ verse: bibleVerses.verse, text: bibleVerses.text })
          .from(bibleVerses)
          .where(
            and(
              eq(bibleVerses.translationId, translationId),
              eq(bibleVerses.bookId, r.bookId),
              eq(bibleVerses.chapter, r.chapter),
              between(bibleVerses.verse, Math.max(1, r.verse - 2), r.verse + 2),
            ),
          )
          .orderBy(asc(bibleVerses.verse));
        // Ne garder qu'une suite continue de versets autour du verset trouvé.
        const at = verses.findIndex((v) => v.verse === r.verse);
        let lo = at;
        let hi = at;
        while (lo > 0 && verses[lo - 1].verse === verses[lo].verse - 1) lo--;
        while (hi < verses.length - 1 && verses[hi + 1].verse === verses[hi].verse + 1) hi++;
        const run = verses.slice(lo, hi + 1);
        run.forEach((v) => covered.add(`${r.bookId}.${r.chapter}.${v.verse}`));
        add({ bookId: r.bookId, chapter: r.chapter, verse: r.verse }, run);
      }
    }
    return out.slice(0, limit);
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
