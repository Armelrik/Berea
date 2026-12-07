import { mockAnswer, type AssistantAnswer, type AssistantMode } from '@berea/shared';

export interface AiGenerateInput {
  question: string;
  mode: AssistantMode;
  /** Historique récent de la conversation (tours précédents), le cas échéant. */
  history: { role: 'user' | 'assistant'; text: string }[];
}

export interface AiGenerateResult {
  answer: AssistantAnswer;
  usage: { inputTokens: number; outputTokens: number };
}

/**
 * Abstraction fournisseur (§8–9) : changer de modèle, ajouter un fournisseur (ex. via le
 * Neon AI Gateway) ou un modèle local sans toucher aux modules métier.
 * Les références renvoyées sont TOUJOURS revérifiées contre la base par AiService.
 */
export interface AiProvider {
  readonly name: string;
  readonly model: string;
  readonly promptVersion: string;
  generate(input: AiGenerateInput): Promise<AiGenerateResult>;
}

/** Fournisseur simulé, déterministe et hors ligne (dev, tests, démonstrations). */
export class MockAiProvider implements AiProvider {
  readonly name = 'mock';
  readonly model = 'berea-mock-1';
  readonly promptVersion = 'mock-2026-12';

  async generate({ question, mode }: AiGenerateInput): Promise<AiGenerateResult> {
    return { answer: mockAnswer(question, mode), usage: { inputTokens: 0, outputTokens: 0 } };
  }
}

export function createAiProvider(name: string): AiProvider {
  switch (name) {
    case 'mock':
      return new MockAiProvider();
    default:
      throw new Error(`AI_PROVIDER inconnu : « ${name} ». Fournisseurs disponibles : mock.`);
  }
}
