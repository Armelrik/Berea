import type { ApiError } from '@berea/shared';

/** URL de l'API BEREA (ex. http://localhost:3000). Absente → l'application fonctionne hors ligne. */
export const API_URL = process.env.EXPO_PUBLIC_BEREA_API_URL?.replace(/\/$/, '');

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

/** Appel JSON vers /v1, avec jeton Bearer facultatif et erreurs au format standard de l'API. */
export async function apiFetch<T>(path: string, opts: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  if (!API_URL) throw new ApiRequestError(0, 'OFFLINE', 'Aucune API configurée.');
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1${path}`, {
      method: opts.method ?? (opts.body === undefined ? 'GET' : 'POST'),
      headers: {
        Accept: 'application/json',
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK', 'Serveur injoignable. Vérifiez votre connexion.');
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (json as ApiError | null)?.error;
    throw new ApiRequestError(res.status, err?.code ?? 'ERROR', err?.message ?? `Erreur ${res.status}`, err?.details);
  }
  return json as T;
}
