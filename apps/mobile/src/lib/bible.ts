import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getBook,
  getChapter as getSampleChapter,
  ref,
  searchBible as searchSample,
  verifyRef as verifySample,
  type ChapterText,
  type SearchHit,
  type VerseRef,
} from '@berea/shared';
import { useEffect, useState } from 'react';

import { API_URL, apiFetch } from './api';

/**
 * Texte biblique servi par l'API : Louis Segond 1910 (domaine public) et King James Française.
 * Chaque chapitre lu est conservé sur l'appareil pour la lecture hors ligne.
 * Sans API configurée, l'application se rabat sur l'échantillon embarqué (LSG uniquement).
 */

export type TranslationId = 'LSG' | 'KJF';
export const TRANSLATION: TranslationId = 'LSG';
export const READABLE_TRANSLATIONS: { id: TranslationId; name: string }[] = [
  { id: 'LSG', name: 'Louis Segond 1910' },
  { id: 'KJF', name: 'King James Française' },
];
/** Échantillon embarqué : uniquement pour la Louis Segond. */
const sample = (t: TranslationId, bookId: string, chapter: number) => (t === 'LSG' ? getSampleChapter(bookId, chapter) : undefined);
/** Vrai si le texte intégral est disponible (API configurée). */
export const fullBible = !!API_URL;

const memory = new Map<string, ChapterText>();
const inflight = new Map<string, Promise<ChapterText | undefined>>();
const storageKey = (k: string) => `berea:bible:${k}`;

interface ApiChapter {
  verses: { verse: number; text: string }[];
}

/** Chapitre : mémoire → stockage de l'appareil → API ; échantillon embarqué en dernier recours. */
export function loadChapter(bookId: string, chapter: number, translation: TranslationId = TRANSLATION): Promise<ChapterText | undefined> {
  // Clé de stockage historique « LSG:GEN.1 » conservée : les chapitres déjà lus restent hors ligne.
  const key = `${translation}:${bookId}.${chapter}`;
  const cached = memory.get(key);
  if (cached) return Promise.resolve(cached);
  if (!API_URL) return Promise.resolve(sample(translation, bookId, chapter));
  const pending = inflight.get(key);
  if (pending) return pending;

  const p = (async () => {
    try {
      const stored = await AsyncStorage.getItem(storageKey(key));
      if (stored) {
        const text = JSON.parse(stored) as ChapterText;
        memory.set(key, text);
        return text;
      }
    } catch {
      // stockage indisponible : on passe à l'API
    }
    try {
      const res = await apiFetch<ApiChapter>(`/bible/${translation}/${bookId}/${chapter}`);
      const text: ChapterText = { bookId, chapter, partial: false, verses: res.verses.map((v) => ({ bookId, chapter, verse: v.verse, text: v.text })) };
      memory.set(key, text);
      AsyncStorage.setItem(storageKey(key), JSON.stringify(text)).catch(() => {});
      return text;
    } catch {
      // Hors connexion et jamais lu : l'échantillon, s'il contient ce chapitre.
      return sample(translation, bookId, chapter);
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
}

/** Chapitre déjà en mémoire (rendu immédiat), sinon undefined. */
export function peekChapter(bookId: string, chapter: number, translation: TranslationId = TRANSLATION): ChapterText | undefined {
  return memory.get(`${translation}:${bookId}.${chapter}`) ?? (API_URL ? undefined : sample(translation, bookId, chapter));
}

export type ChapterStatus = 'loading' | 'ready' | 'missing';

export function useChapter(
  bookId: string,
  chapter: number,
  translation: TranslationId = TRANSLATION,
): { text: ChapterText | undefined; status: ChapterStatus } {
  const key = `${translation}:${bookId}.${chapter}`;
  const [state, setState] = useState(() => initial(bookId, chapter, translation));
  // Changement de chapitre ou de traduction : état recalculé pendant le rendu (sans effet en cascade).
  if (state.key !== key) setState(initial(bookId, chapter, translation));

  useEffect(() => {
    if (state.key !== key || state.status !== 'loading') return;
    let cancelled = false;
    loadChapter(bookId, chapter, translation).then((text) => {
      if (!cancelled) setState({ key, text, status: text ? 'ready' : 'missing' });
    });
    return () => {
      cancelled = true;
    };
  }, [key, bookId, chapter, translation, state.key, state.status]);

  return { text: state.key === key ? state.text : undefined, status: state.key === key ? state.status : 'loading' };
}

function initial(bookId: string, chapter: number, translation: TranslationId): { key: string; text: ChapterText | undefined; status: ChapterStatus } {
  const text = peekChapter(bookId, chapter, translation);
  return { key: `${translation}:${bookId}.${chapter}`, text, status: text ? 'ready' : API_URL ? 'loading' : 'missing' };
}

/** Texte d'un passage (versets d'un même chapitre). */
export function usePassage(r: VerseRef | undefined): { text: string; status: ChapterStatus } {
  const { text, status } = useChapter(r?.bookId ?? 'GEN', r?.chapter ?? 1);
  if (!r) return { text: '', status: 'missing' };
  const end = r.verseEnd ?? r.verse;
  const verses = text?.verses.filter((v) => v.verse >= r.verse && v.verse <= end) ?? [];
  return { text: verses.map((v) => v.text).join(' '), status: verses.length ? 'ready' : status };
}

/**
 * Référence plausible : avec le texte intégral, le livre et le chapitre doivent exister
 * (les versets sont vérifiés par l'API) ; hors ligne, elle doit figurer dans l'échantillon.
 */
export function isRefAvailable(r: VerseRef): boolean {
  if (!API_URL) return verifySample(r);
  const book = getBook(r.bookId);
  return !!book && r.chapter >= 1 && r.chapter <= book.chapters && r.verse >= 1 && (r.verseEnd ?? r.verse) >= r.verse;
}

interface ApiSearch {
  results: { bookId: string; chapter: number; verse: number; text: string }[];
}

/** Recherche plein texte : API (texte intégral) avec délai de saisie, sinon échantillon. */
export function useBibleSearch(q: string): { hits: SearchHit[]; loading: boolean; scope: 'bible' | 'sample' } {
  const query = q.trim();
  const [result, setResult] = useState<{ q: string; hits: SearchHit[] }>({ q: '', hits: [] });

  useEffect(() => {
    if (!API_URL || query.length < 2) return;
    let cancelled = false;
    const t = setTimeout(() => {
      apiFetch<ApiSearch>(`/bible/search?q=${encodeURIComponent(query)}&translation=${TRANSLATION}&limit=50`)
        .then((res) => {
          if (cancelled) return;
          setResult({
            q: query,
            hits: res.results.map((h) => ({ ref: ref(h.bookId, h.chapter, h.verse), verse: { bookId: h.bookId, chapter: h.chapter, verse: h.verse, text: h.text } })),
          });
        })
        .catch(() => !cancelled && setResult({ q: query, hits: searchSample(query) }));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  if (!API_URL) return { hits: searchSample(query), loading: false, scope: 'sample' };
  if (query.length < 2) return { hits: [], loading: false, scope: 'bible' };
  return { hits: result.q === query ? result.hits : [], loading: result.q !== query, scope: 'bible' };
}
