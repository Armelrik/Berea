import type { ChapterText, Verse, VerseRef } from '../types';
import { BOOKS, getBook } from './books';
import { LSG_SAMPLE } from './corpus-lsg';

export const verseKey = (bookId: string, chapter: number, verse: number) =>
  `${bookId}.${chapter}.${verse}`;

export const chapterKey = (bookId: string, chapter: number) => `${bookId}.${chapter}`;

export function ref(bookId: string, chapter: number, verse: number, verseEnd?: number): VerseRef {
  return verseEnd && verseEnd !== verse ? { bookId, chapter, verse, verseEnd } : { bookId, chapter, verse };
}

export function refFromKey(key: string): VerseRef | undefined {
  const [bookId, c, v] = key.split('.');
  const chapter = Number(c);
  const verse = Number(v);
  if (!getBook(bookId) || !chapter || !verse) return undefined;
  return { bookId, chapter, verse };
}

export function formatRef(r: VerseRef, opts: { abbr?: boolean } = {}): string {
  const book = getBook(r.bookId);
  const name = book ? (opts.abbr ? book.abbr : book.name) : r.bookId;
  const end = r.verseEnd && r.verseEnd !== r.verse ? `–${r.verseEnd}` : '';
  return `${name} ${r.chapter}:${r.verse}${end}`;
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Analyse une référence saisie en français : « Jean 1:1-5 », « Jn 3.16 », « 1 Jean 4:8 », « Psaume 23 ».
 * Renvoie `undefined` si le livre est inconnu. Sans verset, `verse` vaut 1 et `wholeChapter` est vrai.
 */
export function parseRef(input: string): (VerseRef & { wholeChapter?: boolean }) | undefined {
  const m = normalize(input).match(/^(.+?)\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if (!m) return undefined;
  const [, rawBook, c, v, vEnd] = m;
  const bookName = rawBook.trim().replace(/^psaume$/, 'psaumes');
  const book =
    BOOKS.find((b) => normalize(b.name) === bookName) ??
    BOOKS.find((b) => normalize(b.abbr) === bookName) ??
    BOOKS.find((b) => normalize(b.name).startsWith(bookName));
  if (!book) return undefined;
  const chapter = Number(c);
  if (chapter < 1 || chapter > book.chapters) return undefined;
  if (!v) return { bookId: book.id, chapter, verse: 1, wholeChapter: true };
  return ref(book.id, chapter, Number(v), vEnd ? Number(vEnd) : undefined);
}

export function getChapter(bookId: string, chapter: number): ChapterText | undefined {
  const passage = LSG_SAMPLE[chapterKey(bookId, chapter)];
  if (!passage) return undefined;
  const verses: Verse[] = Object.entries(passage.verses)
    .map(([v, text]) => ({ bookId, chapter, verse: Number(v), text }))
    .sort((a, b) => a.verse - b.verse);
  return { bookId, chapter, verses, partial: passage.partial };
}

export function getVerse(bookId: string, chapter: number, verse: number): Verse | undefined {
  const text = LSG_SAMPLE[chapterKey(bookId, chapter)]?.verses[verse];
  return text ? { bookId, chapter, verse, text } : undefined;
}

/** Une référence est vérifiée si chacun de ses versets existe dans le corpus disponible. */
export function verifyRef(r: VerseRef): boolean {
  const end = r.verseEnd ?? r.verse;
  if (end < r.verse) return false;
  for (let v = r.verse; v <= end; v++) if (!getVerse(r.bookId, r.chapter, v)) return false;
  return true;
}

export function getPassage(r: VerseRef): Verse[] {
  const end = r.verseEnd ?? r.verse;
  const out: Verse[] = [];
  for (let v = r.verse; v <= end; v++) {
    const verse = getVerse(r.bookId, r.chapter, v);
    if (verse) out.push(verse);
  }
  return out;
}

export function passageText(r: VerseRef): string {
  return getPassage(r)
    .map((v) => v.text)
    .join(' ');
}

/** Chapitres présents dans l'échantillon, dans l'ordre canonique. */
export function availableChapters(): { bookId: string; chapter: number }[] {
  const order = new Map(BOOKS.map((b, i) => [b.id, i]));
  return Object.keys(LSG_SAMPLE)
    .map((k) => {
      const [bookId, c] = k.split('.');
      return { bookId, chapter: Number(c) };
    })
    .sort((a, b) => (order.get(a.bookId)! - order.get(b.bookId)!) || a.chapter - b.chapter);
}

export function adjacentChapter(
  bookId: string,
  chapter: number,
  dir: 1 | -1,
): { bookId: string; chapter: number } | undefined {
  const idx = BOOKS.findIndex((b) => b.id === bookId);
  if (idx < 0) return undefined;
  const next = chapter + dir;
  if (next >= 1 && next <= BOOKS[idx].chapters) return { bookId, chapter: next };
  const nb = BOOKS[idx + dir];
  if (!nb) return undefined;
  return { bookId: nb.id, chapter: dir === 1 ? 1 : nb.chapters };
}

export interface SearchHit {
  verse: Verse;
  ref: VerseRef;
}

/** Recherche plein texte (insensible aux accents) dans le corpus disponible. */
export function searchBible(query: string, limit = 50): SearchHit[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const { bookId, chapter } of availableChapters()) {
    for (const verse of getChapter(bookId, chapter)!.verses) {
      if (normalize(verse.text).includes(q)) {
        hits.push({ verse, ref: ref(bookId, chapter, verse.verse) });
        if (hits.length >= limit) return hits;
      }
    }
  }
  return hits;
}

const DAILY: VerseRef[] = [
  ref('ACT', 17, 11),
  ref('PSA', 119, 105),
  ref('HEB', 4, 12),
  ref('MAT', 11, 28),
  ref('PHP', 4, 6, 7),
  ref('JOS', 1, 8),
  ref('JHN', 14, 6),
  ref('2TI', 3, 16, 17),
  ref('JHN', 3, 16),
  ref('PSA', 23, 1),
];

/** Verset du jour : rotation déterministe selon la date (jour de l'année). */
export function verseOfTheDay(date = new Date()): VerseRef {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
  return DAILY[day % DAILY.length];
}

/** Le verset fondateur de BEREA (Actes 17:11) — utilisé sur l'écran d'accueil. */
export const BEREA_VERSE = ref('ACT', 17, 11);
