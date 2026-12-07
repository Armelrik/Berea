import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { API_URL, apiFetch, ApiRequestError } from './api';

/**
 * Session de l'utilisateur connecté à l'API. Le jeton est conservé dans le stockage sécurisé
 * du système (Keychain / Keystore) — jamais dans le stockage applicatif ni dans l'export de données.
 */

export interface SessionUser {
  id: string;
  email: string;
  displayName: string | null;
}

interface AuthResponse {
  user: SessionUser;
  token: string;
}

const TOKEN_KEY = 'berea.session.token';

const tokenStore = {
  get: async () => (Platform.OS === 'web' ? globalThis.localStorage?.getItem(TOKEN_KEY) ?? null : SecureStore.getItemAsync(TOKEN_KEY)),
  set: async (v: string) => (Platform.OS === 'web' ? globalThis.localStorage?.setItem(TOKEN_KEY, v) : SecureStore.setItemAsync(TOKEN_KEY, v)),
  clear: async () => (Platform.OS === 'web' ? globalThis.localStorage?.removeItem(TOKEN_KEY) : SecureStore.deleteItemAsync(TOKEN_KEY)),
};

interface SessionValue {
  enabled: boolean;
  token: string | null;
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: (allDevices?: boolean) => Promise<void>;
}

const Ctx = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);

  // Reprise de session au démarrage (§16 « reprise de session »).
  useEffect(() => {
    if (!API_URL) return;
    let cancelled = false;
    (async () => {
      const saved = await tokenStore.get();
      if (!saved) return;
      try {
        const me = await apiFetch<SessionUser>('/me', { token: saved });
        if (!cancelled) {
          setToken(saved);
          setUser(me);
        }
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 401) await tokenStore.clear();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const accept = useCallback(async (res: AuthResponse) => {
    await tokenStore.set(res.token);
    setToken(res.token);
    setUser(res.user);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      enabled: !!API_URL,
      token,
      user,
      login: async (email, password) => accept(await apiFetch<AuthResponse>('/auth/login', { body: { email, password } })),
      register: async (email, password, displayName) =>
        accept(await apiFetch<AuthResponse>('/auth/register', { body: { email, password, displayName: displayName || undefined } })),
      logout: async (allDevices = false) => {
        try {
          if (token) await apiFetch(allDevices ? '/auth/logout-all' : '/auth/logout', { method: 'POST', token });
        } finally {
          await tokenStore.clear();
          setToken(null);
          setUser(null);
        }
      },
    }),
    [token, user, accept],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession doit être utilisé dans <SessionProvider>');
  return ctx;
}
