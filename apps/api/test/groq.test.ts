import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AiBusyError, GroqAiProvider } from '../src/ai/groq';

/** Faux serveur compatible OpenAI : renvoie la réponse préparée et mémorise la requête reçue. */
let server: Server;
let reply: { status: number; body: unknown };
let queue: { status: number; body: unknown }[] = [];
let calls = 0;
let received: { auth?: string; body?: any };
let baseUrl: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      received = { auth: req.headers.authorization, body: JSON.parse(raw) };
      calls++;
      const r = queue.shift() ?? reply;
      res.writeHead(r.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(r.body));
    });
  });
  await new Promise<void>((r) => server.listen(0, r));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

const provider = () => new GroqAiProvider({ apiKey: 'test-key', model: 'test-model', baseUrl, timeoutMs: 5000 });
const passages = [{ id: 'JHN.3.16', label: 'Jean 3:16', text: 'Car Dieu a tant aimé le monde…', ref: { bookId: 'JHN', chapter: 3, verse: 16 } }];
const completion = (content: unknown) => ({
  status: 200,
  body: { choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }], usage: { prompt_tokens: 120, completion_tokens: 80 } },
});

describe('GroqAiProvider', () => {
  it('transmet les passages et ne garde que les références fournies', async () => {
    reply = completion({
      summary: 'Résumé',
      sections: [{ kind: 'texte', title: 'Texte', body: ['…'] }],
      references: ['JHN.3.16', 'REV.22.21', 'jhn.3.16'],
      certainty: 'texte-explicite',
    });
    const res = await provider().generate({ question: 'Jean 3:16 ?', mode: 'expliquer', history: [], passages });
    expect(res.answer.references).toEqual([{ bookId: 'JHN', chapter: 3, verse: 16 }]); // référence inventée écartée, doublon fusionné
    expect(res.usage).toEqual({ inputTokens: 120, outputTokens: 80 });
    expect(received.auth).toBe('Bearer test-key');
    expect(received.body.model).toBe('test-model');
    expect(received.body.response_format).toEqual({ type: 'json_object' });
    expect(received.body.messages.at(-1).content).toContain('[JHN.3.16] Jean 3:16');
  });

  it('normalise les valeurs inattendues', async () => {
    reply = completion({ summary: 'S', sections: [{ kind: 'autre', title: 'T', body: ['b'] }], certainty: 'absolue' });
    const res = await provider().generate({ question: 'q', mode: 'theme', history: [], passages: [] });
    expect(res.answer.sections[0].kind).toBe('pistes');
    expect(res.answer.certainty).toBe('incertain');
    expect(res.answer.references).toEqual([]);
  });

  it('échoue proprement sur une réponse non conforme ou une erreur HTTP', async () => {
    reply = completion('pas du JSON');
    await expect(provider().generate({ question: 'q', mode: 'expliquer', history: [], passages })).rejects.toThrow(/non conforme/);
    reply = { status: 500, body: { error: { message: 'panne' } } };
    await expect(provider().generate({ question: 'q', mode: 'expliquer', history: [], passages })).rejects.toThrow(/500/);
  });

  it('réessaie une fois après une limite de débit courte, sinon signale la saturation', async () => {
    const ok = completion({ summary: 'S', sections: [{ kind: 'texte', title: 'T', body: ['b'] }], certainty: 'incertain' });
    queue = [{ status: 429, body: { error: { message: 'Rate limit reached. Please try again in 200ms.' } } }, ok];
    calls = 0;
    const res = await provider().generate({ question: 'q', mode: 'expliquer', history: [], passages });
    expect(res.answer.summary).toBe('S');
    expect(calls).toBe(2);

    queue = [];
    reply = { status: 429, body: { error: { message: 'Rate limit reached. Please try again in 42s.' } } };
    const err = await provider().generate({ question: 'q', mode: 'expliquer', history: [], passages }).catch((e) => e);
    expect(err).toBeInstanceOf(AiBusyError);
    expect(err.retryAfterSeconds).toBe(42);
  });
});
