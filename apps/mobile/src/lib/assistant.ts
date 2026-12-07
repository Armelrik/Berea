import { mockAnswer, type AssistantAnswer, type AssistantMode } from '@berea/shared';

import { API_URL, apiFetch } from './api';

/**
 * Client de l'assistant. Les applications ne contactent JAMAIS directement un fournisseur
 * de modèle ni ne contiennent de clé : elles passent par l'API BEREA (cahier des charges §9).
 *
 * - Sans `EXPO_PUBLIC_BEREA_API_URL` : assistant simulé, hors ligne (prototype).
 * - Avec : POST {API}/v1/ai/ask — références revérifiées côté serveur, quota, et conversation
 *   enregistrée si l'utilisateur est connecté.
 */
export interface AskInput {
  question: string;
  mode: AssistantMode;
  conversationId: string;
  token?: string | null;
}

export interface AssistantClient {
  readonly simulated: boolean;
  ask(input: AskInput): Promise<AssistantAnswer>;
}

const mockClient: AssistantClient = {
  simulated: true,
  async ask({ question, mode }) {
    await new Promise((r) => setTimeout(r, 600));
    return mockAnswer(question, mode);
  },
};

const httpClient: AssistantClient = {
  simulated: false,
  ask: ({ token, ...body }) => apiFetch<AssistantAnswer>('/ai/ask', { body, token }),
};

export const assistant: AssistantClient = API_URL ? httpClient : mockClient;
