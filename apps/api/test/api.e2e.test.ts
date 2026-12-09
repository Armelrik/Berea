import type { INestApplication } from '@nestjs/common';
import { verifyRef, type AssistantAnswer } from '@berea/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../src/app';
import { createDatabase } from '../src/db/client';

let app: INestApplication;
let http: ReturnType<typeof request>;

beforeAll(async () => {
  const database = createDatabase({ url: '' }); // PGlite en mémoire
  ({ app } = await createApp({ database, logger: false, config: { aiAnonymousDailyQuota: 3, aiDailyQuota: 5 } }));
  await app.init();
  http = request(app.getHttpServer());
});

afterAll(async () => {
  await app?.close();
});

async function register(email: string) {
  const res = await http.post('/v1/auth/register').send({ email, password: 'motdepasse-solide', displayName: 'Test' }).expect(201);
  return res.body.token as string;
}

describe('socle', () => {
  it('répond sur /v1/health et renvoie un identifiant de corrélation', async () => {
    const res = await http.get('/v1/health').set('x-request-id', 'test-correlation-01').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'pglite' });
    expect(res.headers['x-request-id']).toBe('test-correlation-01');
  });

  it('publie le document OpenAPI', async () => {
    const res = await http.get('/docs/openapi.json').expect(200);
    expect(res.body.paths['/v1/ai/ask']).toBeDefined();
    expect(res.body.paths['/v1/journal']).toBeDefined();
  });

  it('renvoie les erreurs au format standard', async () => {
    const res = await http.post('/v1/auth/register').send({ email: 'pas-un-email', password: 'court' }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toEqual(expect.arrayContaining(['email', 'password']));
    expect(res.body.error.requestId).toBeTruthy();
  });
});

describe('Bible', () => {
  it('liste les 66 livres et les traductions', async () => {
    expect((await http.get('/v1/bible/books').expect(200)).body).toHaveLength(66);
    const translations = (await http.get('/v1/bible/translations').expect(200)).body;
    expect(translations.find((t: { id: string }) => t.id === 'KJF').license).toBe('licensed');
  });

  it('sert un chapitre disponible', async () => {
    const res = await http.get('/v1/bible/LSG/jhn/1').expect(200);
    expect(res.body.verses[0]).toEqual({ verse: 1, text: expect.stringContaining('Au commencement était la Parole') });
    expect(res.body.available).toBe(true);
  });

  it('sert la King James Française pour la comparaison', async () => {
    const res = await http.get('/v1/bible/KJF/JHN/3').expect(200);
    expect(res.body.verses.find((v: { verse: number }) => v.verse === 16).text).toContain('son seul Fils engendré');
  });

  it('refuse une traduction inconnue', async () => {
    const res = await http.get('/v1/bible/XYZ/JHN/1').expect(404);
    expect(res.body.error.code).toBe('TRANSLATION_NOT_FOUND');
  });

  it('refuse un chapitre hors limites', async () => {
    await http.get('/v1/bible/LSG/JHN/99').expect(404);
  });

  it('recherche sans tenir compte des accents', async () => {
    const res = await http.get('/v1/bible/search').query({ q: 'lumiere' }).expect(200);
    expect(res.body.results.length).toBeGreaterThan(3);
    expect(res.body.results[0].label).toMatch(/^Genèse 1:/);
  });

  it('vérifie une référence', async () => {
    const ok = await http.get('/v1/bible/verify').query({ ref: 'Jean 1:1-3' }).expect(200);
    expect(ok.body).toMatchObject({ valid: true });
    expect(ok.body.verses).toHaveLength(3);
    const ko = await http.get('/v1/bible/verify').query({ ref: 'Jean 1:60' }).expect(200); // Jean 1 compte 51 versets
    expect(ko.body.valid).toBe(false);
  });

  it('sert le texte intégral Louis Segond 1910', async () => {
    const rev = await http.get('/v1/bible/LSG/REV/22').expect(200);
    expect(rev.body.verses).toHaveLength(21);
    const ps = await http.get('/v1/bible/LSG/PSA/119').expect(200);
    expect(ps.body.verses).toHaveLength(176);
    const jn = await http.get('/v1/bible/verify').query({ ref: 'Jean 3:16' }).expect(200);
    expect(jn.body.verses[0].text).toMatch(/^Car Dieu a tant aimé le monde/);
  });

  it('recherche sans tenir compte des accents ni du type d’apostrophe', async () => {
    const res = await http.get('/v1/bible/search').query({ q: "qu'il a donné son Fils", limit: 5 }).expect(200);
    expect(res.body.results.map((r: { label: string }) => r.label)).toContain('Jean 3:16');
  });
});

describe('Authentification', () => {
  it('inscrit, connecte, identifie et déconnecte', async () => {
    const token = await register('Alice@Example.org');
    const me = await http.get('/v1/me').set('authorization', `Bearer ${token}`).expect(200);
    expect(me.body.email).toBe('alice@example.org');
    expect(me.body).not.toHaveProperty('passwordHash');

    await http.post('/v1/auth/register').send({ email: 'alice@example.org', password: 'motdepasse-solide' }).expect(409);
    const bad = await http.post('/v1/auth/login').send({ email: 'alice@example.org', password: 'faux-mot-de-passe' }).expect(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');

    const login = await http.post('/v1/auth/login').send({ email: 'alice@example.org', password: 'motdepasse-solide' }).expect(200);
    await http.post('/v1/auth/logout').set('authorization', `Bearer ${login.body.token}`).expect(204);
    await http.get('/v1/me').set('authorization', `Bearer ${login.body.token}`).expect(401);
    // L'autre session reste valide…
    await http.get('/v1/me').set('authorization', `Bearer ${token}`).expect(200);
    // … jusqu'à la déconnexion de tous les appareils.
    await http.post('/v1/auth/logout-all').set('authorization', `Bearer ${token}`).expect(204);
    await http.get('/v1/me').set('authorization', `Bearer ${token}`).expect(401);
  });

  it('exige un jeton', async () => {
    const res = await http.get('/v1/journal').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('Journal privé', () => {
  it('gère le cycle de vie complet et isole les utilisateurs', async () => {
    const a = await register('journal-a@example.org');
    const b = await register('journal-b@example.org');
    const auth = (t: string) => ({ authorization: `Bearer ${t}` });

    const created = await http
      .post('/v1/journal')
      .set(auth(a))
      .send({ kind: 'priere', title: 'Merci', body: 'Pour cette journée.', tags: ['gratitude'], references: [{ bookId: 'PSA', chapter: 23, verse: 1 }] })
      .expect(201);
    const id = created.body.id;
    expect(created.body).not.toHaveProperty('userId');

    // Mise à jour partielle : les autres champs sont conservés.
    const patched = await http.patch(`/v1/journal/${id}`).set(auth(a)).send({ body: 'Pour cette belle journée.' }).expect(200);
    expect(patched.body).toMatchObject({ kind: 'priere', title: 'Merci', tags: ['gratitude'], body: 'Pour cette belle journée.' });

    await http.post('/v1/journal').set(auth(a)).send({ title: 'Note', body: 'Autre chose' }).expect(201);
    const list = await http.get('/v1/journal').query({ q: 'belle' }).set(auth(a)).expect(200);
    expect(list.body.page.total).toBe(1);
    expect((await http.get('/v1/journal').set(auth(a)).expect(200)).body.page.total).toBe(2);

    // B ne voit ni ne modifie les entrées de A.
    expect((await http.get('/v1/journal').set(auth(b)).expect(200)).body.data).toEqual([]);
    await http.get(`/v1/journal/${id}`).set(auth(b)).expect(404);
    await http.patch(`/v1/journal/${id}`).set(auth(b)).send({ title: 'piraté' }).expect(404);
    await http.delete(`/v1/journal/${id}`).set(auth(b)).expect(404);

    await http.delete(`/v1/journal/${id}`).set(auth(a)).expect(204);
    await http.get(`/v1/journal/${id}`).set(auth(a)).expect(404);
  });
});

describe('Assistant IA', () => {
  it('répond sans connexion, avec des références vérifiées et le quota', async () => {
    const res = await http.post('/v1/ai/ask').send({ question: 'Que signifie Jean 1:1 ?' }).expect(200);
    const answer = res.body as AssistantAnswer;
    expect(answer.sections.length).toBeGreaterThan(0);
    expect(answer.references.length).toBeGreaterThan(0);
    expect(answer.references.every(verifyRef)).toBe(true);
    expect(answer.meta).toMatchObject({ provider: 'mock', quota: { limit: 3, used: 1, remaining: 2 } });
  });

  it('applique le quota quotidien des visiteurs', async () => {
    await http.post('/v1/ai/ask').send({ question: 'Le baptême' }).expect(200);
    await http.post('/v1/ai/ask').send({ question: 'Le salut' }).expect(200);
    const res = await http.post('/v1/ai/ask').send({ question: 'Encore une' }).expect(429);
    expect(res.body.error.code).toBe('QUOTA_EXCEEDED');
  });

  it('enregistre les conversations des membres, privées', async () => {
    const a = await register('ia-a@example.org');
    const b = await register('ia-b@example.org');
    const auth = (t: string) => ({ authorization: `Bearer ${t}` });

    await http.post('/v1/ai/ask').set(auth(a)).send({ question: 'Qui étaient les Béréens ?', conversationId: 'conv-1' }).expect(200);
    await http.post('/v1/ai/ask').set(auth(a)).send({ question: 'Et le Psaume 23 ?', conversationId: 'conv-1', mode: 'examiner' }).expect(200);

    const list = await http.get('/v1/ai/conversations').set(auth(a)).expect(200);
    expect(list.body).toHaveLength(1);
    const conv = await http.get(`/v1/ai/conversations/${list.body[0].id}`).set(auth(a)).expect(200);
    expect(conv.body.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant']);

    await http.get(`/v1/ai/conversations/${list.body[0].id}`).set(auth(b)).expect(404);
    expect((await http.get('/v1/ai/quota').set(auth(a)).expect(200)).body).toMatchObject({ limit: 5, used: 2 });

    await http.patch(`/v1/ai/conversations/${list.body[0].id}`).set(auth(a)).send({ title: 'Bérée' }).expect(200);
    await http.delete(`/v1/ai/conversations/${list.body[0].id}`).set(auth(a)).expect(204);
    expect((await http.get('/v1/ai/conversations').set(auth(a)).expect(200)).body).toEqual([]);
  });
});

describe('Données personnelles', () => {
  it('exporte puis supprime le compte et ses données', async () => {
    const t = await register('rgpd@example.org');
    const auth = { authorization: `Bearer ${t}` };
    await http.post('/v1/journal').set(auth).send({ title: 'Secret', body: 'Privé' }).expect(201);
    const exported = await http.get('/v1/me/export').set(auth).expect(200);
    expect(exported.body.journal).toHaveLength(1);
    expect(exported.body.profile.email).toBe('rgpd@example.org');

    await http.delete('/v1/me').set(auth).expect(204);
    await http.get('/v1/me').set(auth).expect(401);
    await http.post('/v1/auth/login').send({ email: 'rgpd@example.org', password: 'motdepasse-solide' }).expect(401);
  });
});
