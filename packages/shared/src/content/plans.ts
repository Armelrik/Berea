import type { ReadingPlan, ReadingPlanDay } from '../types';
import { BOOKS } from '../bible/books';

function allChapters(ids?: string[]) {
  const books = ids ? BOOKS.filter((b) => ids.includes(b.id)) : BOOKS;
  return books.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ bookId: b.id, chapter: i + 1 })));
}

/** Répartit des chapitres sur `days` jours, de façon aussi régulière que possible. */
function spread(chapters: { bookId: string; chapter: number }[], days: number): ReadingPlanDay[] {
  const out: ReadingPlanDay[] = [];
  for (let d = 0; d < days; d++) {
    const from = Math.round((d * chapters.length) / days);
    const to = Math.round(((d + 1) * chapters.length) / days);
    out.push({ day: d + 1, readings: chapters.slice(from, to) });
  }
  return out;
}

export const READING_PLANS: ReadingPlan[] = [
  {
    id: 'bible-1-an',
    title: 'La Bible en 1 an',
    description: 'Les 1 189 chapitres répartis sur 365 jours, dans l’ordre canonique.',
    days: spread(allChapters(), 365),
  },
  {
    id: 'evangiles-30',
    title: 'Les Évangiles en 30 jours',
    description: 'Matthieu, Marc, Luc et Jean — environ 3 chapitres par jour.',
    days: spread(allChapters(['MAT', 'MRK', 'LUK', 'JHN']), 30),
  },
  {
    id: 'psaumes-50',
    title: 'Les Psaumes en 50 jours',
    description: 'Trois psaumes par jour pour prier avec les Écritures.',
    days: spread(allChapters(['PSA']), 50),
  },
];

export const getPlan = (id: string) => READING_PLANS.find((p) => p.id === id);
