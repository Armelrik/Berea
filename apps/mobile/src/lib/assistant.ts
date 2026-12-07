import { mockAnswer, type AssistantAnswer, type AssistantMode } from '@berea/shared';

/**
 * Client de l'assistant. Les applications ne contactent JAMAIS directement un fournisseur
 * de modèle ni ne contiennent de clé : elles passent par l'API BEREA (cahier des charges §9).
 *
 * - Sans `EXPO_PUBLIC_BEREA_API_URL` : assistant simulé, hors ligne (prototype).
 * - Avec : appel à POST {API}/v1/ai/ask, qui renvoie une `AssistantAnswer` aux références vérifiées.
 */
export interface AssistantClient {
  readonly simulated: boolean;
  ask(input: { question: string; mode: AssistantMode; conversationId: string }): Promise<AssistantAnswer>;
}

const API_URL = process.env.EXPO_PUBLIC_BEREA_API_URL;

const mockClient: AssistantClient = {
  simulated: true,
  async ask({ question, mode }) {
    await new Promise((r) => setTimeout(r, 600));
    return mockAnswer(question, mode);
  },
};

const httpClient = (base: string): AssistantClient => ({
  simulated: false,
  async ask(input) {
    const res = await fetch(`${base.replace(/\/$/, '')}/v1/ai/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(`Assistant indisponible (${res.status})`);
    return (await res.json()) as AssistantAnswer;
  },
});

export const assistant: AssistantClient = API_URL ? httpClient(API_URL) : mockClient;
