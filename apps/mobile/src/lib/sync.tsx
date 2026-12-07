import type { SyncResponse } from '@berea/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';

import { apiFetch, ApiRequestError } from './api';
import { useSession } from './session';
import { initialSync, now, useStore } from './store';
import { applySyncResult, batches, collectOutgoing, hasPending } from './sync-core';

/**
 * Synchronisation du journal et des méditations avec le compte (hors ligne d'abord).
 * Déclenchée à la connexion, au retour au premier plan, et quelques secondes après une modification locale.
 * Sans connexion réseau, les modifications restent en attente et partent à la prochaine occasion.
 */

type Status = 'idle' | 'syncing' | 'error' | 'offline';

interface SyncValue {
  available: boolean;
  status: Status;
  error: string | null;
  lastSyncAt: string | null;
  pendingCount: number;
  syncNow: () => Promise<void>;
}

const Ctx = createContext<SyncValue | null>(null);
const DEBOUNCE_MS = 3000;

export function SyncProvider({ children }: { children: ReactNode }) {
  const { state, ready, set } = useStore();
  const { token } = useSession();
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const stateRef = useRef(state);
  const running = useRef(false);
  const again = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const syncNow = useCallback(async () => {
    if (!token || !ready) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setStatus('syncing');
    setError(null);
    try {
      do {
        again.current = false;
        const out = collectOutgoing(stateRef.current);
        let cursor = stateRef.current.sync.cursor;
        for (const batch of batches(out)) {
          const res = await apiFetch<SyncResponse>('/sync', { token, body: { cursor: cursor ?? undefined, ...batch } });
          cursor = res.cursor;
          const at = now();
          // Mise à jour synchrone de la référence : un envoi suivant part de l'état fusionné.
          stateRef.current = applySyncResult(stateRef.current, batch, res, at);
          set((s) => applySyncResult(s, batch, res, at));
        }
      } while (again.current);
      setStatus('idle');
    } catch (e) {
      if (e instanceof ApiRequestError) {
        setStatus('error');
        setError(e.message);
      } else {
        setStatus('offline');
        setError('Hors connexion : vos modifications seront envoyées plus tard.');
      }
    } finally {
      running.current = false;
    }
  }, [token, ready, set]);

  // Changement de compte ou déconnexion : on repart de zéro (le prochain compte reçoit le contenu local).
  const previousToken = useRef(token);
  useEffect(() => {
    if (previousToken.current && previousToken.current !== token) {
      set((s) => ({ ...s, sync: { ...initialSync, pending: s.sync.pending, tombstones: s.sync.tombstones } }));
    }
    previousToken.current = token;
  }, [token, set]);

  // Connexion / démarrage, puis retour au premier plan.
  useEffect(() => {
    if (!token || !ready) return;
    const t = setTimeout(() => void syncNow(), 0);
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') void syncNow();
    });
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [token, ready, syncNow]);

  // Modifications locales : envoi différé.
  const pending = hasPending(state.sync);
  useEffect(() => {
    if (!token || !ready || !pending) return;
    const t = setTimeout(() => void syncNow(), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [state.journal, state.meditations, state.sync.tombstones, pending, token, ready, syncNow]);

  const pendingCount =
    state.sync.pending.journal.length +
    state.sync.pending.meditations.length +
    Object.keys(state.sync.tombstones.journal).length +
    Object.keys(state.sync.tombstones.meditations).length;

  const value = useMemo<SyncValue>(
    () => ({ available: !!token, status, error, lastSyncAt: state.sync.lastSyncAt, pendingCount, syncNow }),
    [token, status, error, state.sync.lastSyncAt, pendingCount, syncNow],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSync() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSync doit être utilisé dans <SyncProvider>');
  return ctx;
}
