import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AiConversation,
  CommunityComment,
  CommunityPost,
  HighlightColor,
  JournalEntry,
  Meditation,
  MemorizationCard,
  VerseRef,
} from '@berea/shared';
import type { TranslationId } from './bible';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * Stockage local (AsyncStorage), source de vérité sur l'appareil. Avec un compte, le journal et les
 * méditations sont synchronisés via l'API (voir lib/sync.tsx) ; ils restent privés.
 */

export interface Settings {
  displayName: string;
  fontScale: number;
  lineHeight: number;
  reminders: boolean;
  aiAssistInMeditation: boolean;
  /** Traduction de lecture. */
  translation: TranslationId;
  /** Version affichée sous chaque verset en mode comparaison (null : comparaison désactivée). */
  compareWith: TranslationId | null;
}

export interface AppState {
  version: 1;
  settings: Settings;
  highlights: Record<string, HighlightColor>;
  bookmarks: string[];
  notes: Record<string, string>;
  lastRead: { bookId: string; chapter: number };
  history: { bookId: string; chapter: number; at: string }[];
  journal: JournalEntry[];
  meditations: Meditation[];
  conversations: AiConversation[];
  activePlan: string;
  planProgress: Record<string, number[]>;
  memorization: MemorizationCard[];
  myPosts: CommunityPost[];
  reacted: Record<string, boolean>;
  comments: Record<string, CommunityComment[]>;
  reported: string[];
  savedStudies: string[];
  sync: SyncState;
}

/**
 * État de synchronisation (hors ligne d'abord). `pending` liste les identifiants modifiés localement
 * depuis le dernier envoi accepté ; `tombstones` garde la date des suppressions à propager.
 * Un curseur nul signifie « jamais synchronisé avec ce compte » : tout le contenu local est alors envoyé.
 */
export interface SyncState {
  cursor: string | null;
  lastSyncAt: string | null;
  pending: { journal: string[]; meditations: string[] };
  tombstones: { journal: Record<string, string>; meditations: Record<string, string> };
}

export const initialSync: SyncState = {
  cursor: null,
  lastSyncAt: null,
  pending: { journal: [], meditations: [] },
  tombstones: { journal: {}, meditations: {} },
};

const KEY = 'berea:state:v1';

export const initialState: AppState = {
  version: 1,
  settings: { displayName: '', fontScale: 1, lineHeight: 1.6, reminders: false, aiAssistInMeditation: true, translation: 'LSG', compareWith: null },
  highlights: { 'JHN.1.2': 'yellow' },
  bookmarks: [],
  notes: {},
  lastRead: { bookId: 'JHN', chapter: 1 },
  history: [],
  journal: [],
  meditations: [],
  conversations: [],
  activePlan: 'bible-1-an',
  // Démo : progression d'environ 24 % sur « La Bible en 1 an ».
  planProgress: { 'bible-1-an': Array.from({ length: 88 }, (_, i) => i + 1) },
  memorization: [],
  myPosts: [],
  reacted: {},
  comments: {},
  reported: [],
  savedStudies: [],
  sync: initialSync,
};

type SyncKind = 'journal' | 'meditations';

/** Marque un enregistrement comme modifié localement (et, s'il est supprimé, garde sa pierre tombale). */
function markPending(sync: SyncState, kind: SyncKind, id: string, deletedAt?: string): SyncState {
  const pending = sync.pending[kind].includes(id) ? sync.pending[kind] : [...sync.pending[kind], id];
  const tombstones = { ...sync.tombstones[kind] };
  if (deletedAt) tombstones[id] = deletedAt;
  else delete tombstones[id];
  return { ...sync, pending: { ...sync.pending, [kind]: pending }, tombstones: { ...sync.tombstones, [kind]: tombstones } };
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export const now = () => new Date().toISOString();

interface StoreValue {
  state: AppState;
  ready: boolean;
  set: (fn: (s: AppState) => AppState) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          setState({
            ...initialState,
            ...parsed,
            settings: { ...initialState.settings, ...parsed.settings },
            sync: { ...initialSync, ...parsed.sync },
          });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
  }, [state, ready]);

  const set = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);
  const value = useMemo(() => ({ state, ready, set }), [state, ready, set]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore doit être utilisé dans <StoreProvider>');
  return ctx;
}

/* ---------- Actions métier ---------- */

export function useActions() {
  const { set } = useStore();
  return useMemo(
    () => ({
      updateSettings: (patch: Partial<Settings>) => set((s) => ({ ...s, settings: { ...s.settings, ...patch } })),

      toggleHighlight: (keys: string[], color: HighlightColor = 'yellow') =>
        set((s) => {
          const highlights = { ...s.highlights };
          const allSame = keys.every((k) => highlights[k] === color);
          keys.forEach((k) => (allSame ? delete highlights[k] : (highlights[k] = color)));
          return { ...s, highlights };
        }),

      toggleBookmark: (keys: string[]) =>
        set((s) => {
          const has = keys.every((k) => s.bookmarks.includes(k));
          const bookmarks = has ? s.bookmarks.filter((k) => !keys.includes(k)) : [...new Set([...s.bookmarks, ...keys])];
          return { ...s, bookmarks };
        }),

      setNote: (key: string, text: string) =>
        set((s) => {
          const notes = { ...s.notes };
          if (text.trim()) notes[key] = text;
          else delete notes[key];
          return { ...s, notes };
        }),

      markRead: (bookId: string, chapter: number) =>
        set((s) => {
          if (s.lastRead.bookId === bookId && s.lastRead.chapter === chapter) return s;
          const history = [{ bookId, chapter, at: now() }, ...s.history.filter((h) => h.bookId !== bookId || h.chapter !== chapter)].slice(0, 30);
          return { ...s, lastRead: { bookId, chapter }, history };
        }),

      saveJournal: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): string => {
        const id = entry.id ?? uid();
        set((s) => {
          const existing = s.journal.find((j) => j.id === id);
          const next: JournalEntry = { ...entry, id, createdAt: existing?.createdAt ?? now(), updatedAt: now() };
          return {
            ...s,
            journal: existing ? s.journal.map((j) => (j.id === id ? next : j)) : [next, ...s.journal],
            sync: markPending(s.sync, 'journal', id),
          };
        });
        return id;
      },
      deleteJournal: (id: string) =>
        set((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== id), sync: markPending(s.sync, 'journal', id, now()) })),

      saveMeditation: (m: Meditation) =>
        set((s) => {
          const exists = s.meditations.some((x) => x.id === m.id);
          const next = { ...m, updatedAt: now() };
          return {
            ...s,
            meditations: exists ? s.meditations.map((x) => (x.id === m.id ? next : x)) : [next, ...s.meditations],
            sync: markPending(s.sync, 'meditations', m.id),
          };
        }),
      deleteMeditation: (id: string) =>
        set((s) => ({
          ...s,
          meditations: s.meditations.filter((m) => m.id !== id),
          sync: markPending(s.sync, 'meditations', id, now()),
        })),

      upsertConversation: (c: AiConversation) =>
        set((s) => {
          const others = s.conversations.filter((x) => x.id !== c.id);
          return { ...s, conversations: [c, ...others] };
        }),
      deleteConversation: (id: string) => set((s) => ({ ...s, conversations: s.conversations.filter((c) => c.id !== id) })),

      setActivePlan: (id: string) => set((s) => ({ ...s, activePlan: id })),
      togglePlanDay: (planId: string, day: number) =>
        set((s) => {
          const done = s.planProgress[planId] ?? [];
          const next = done.includes(day) ? done.filter((d) => d !== day) : [...done, day].sort((a, b) => a - b);
          return { ...s, planProgress: { ...s.planProgress, [planId]: next } };
        }),

      addMemorization: (key: string, r: VerseRef) =>
        set((s) =>
          s.memorization.some((m) => m.key === key)
            ? s
            : { ...s, memorization: [...s.memorization, { key, ref: r, box: 0, nextReview: now(), addedAt: now() }] },
        ),
      reviewMemorization: (key: string, success: boolean) =>
        set((s) => ({
          ...s,
          memorization: s.memorization.map((m) => {
            if (m.key !== key) return m;
            // Répétition espacée (Leitner) : 1, 2, 4, 8, 16, 32 jours.
            const box = success ? Math.min(m.box + 1, 5) : 0;
            const next = new Date(Date.now() + (success ? 2 ** box : 0) * 86400000);
            return { ...m, box, nextReview: next.toISOString() };
          }),
        })),
      removeMemorization: (key: string) => set((s) => ({ ...s, memorization: s.memorization.filter((m) => m.key !== key) })),

      publishPost: (p: CommunityPost) => set((s) => ({ ...s, myPosts: [p, ...s.myPosts] })),
      toggleReaction: (postId: string) => set((s) => ({ ...s, reacted: { ...s.reacted, [postId]: !s.reacted[postId] } })),
      addComment: (postId: string, c: CommunityComment) =>
        set((s) => ({ ...s, comments: { ...s.comments, [postId]: [...(s.comments[postId] ?? []), c] } })),
      report: (postId: string) => set((s) => ({ ...s, reported: [...new Set([...s.reported, postId])] })),

      toggleSavedStudy: (id: string) =>
        set((s) => ({ ...s, savedStudies: s.savedStudies.includes(id) ? s.savedStudies.filter((x) => x !== id) : [...s.savedStudies, id] })),

      resetAll: () => set(() => initialState),
    }),
    [set],
  );
}
