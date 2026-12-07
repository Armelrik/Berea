import type { INestApplication } from '@nestjs/common';
import type { SyncResponse } from '@berea/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../src/app';
import { createDatabase } from '../src/db/client';

let app: INestApplication;
let http: ReturnType<typeof request>;

beforeAll(async () => {
  ({ app } = await createApp({ database: createDatabase({ url: '' }), logger: false }));
  await app.init();
  http = request(app.getHttpServer());
});

afterAll(async () => {
  await app?.close();
});

async function token(email: string) {
  const res = await http.post('/v1/auth/register').send({ email, password: 'motdepasse-solide' }).expect(201);
  return res.body.token as string;
}

const t = (minutes: number) => new Date(Date.UTC(2026, 11, 7, 10, minutes)).toISOString();

const entry = (id: string, minutes: number, extra: Record<string, unknown> = {}) => ({
  id,
  kind: 'note',
  title: `Titre ${id}`,
  body: `Corps ${id}`,
  tags: [],
  references: [],
  createdAt: t(0),
  updatedAt: t(minutes),
  ...extra,
});

async function sync(tok: string, body: object): Promise<SyncResponse> {
  const res = await http.post('/v1/sync').set('authorization', `Bearer ${tok}`).send(body).expect(200);
  return res.body;
}

describe('Synchronisation', () => {
  it('propage les créations, modifications et suppressions entre deux appareils', async () => {
    const tok = await token('sync-a@example.org');

    // Appareil 1 : première synchronisation avec une entrée et une méditation.
    const s1 = await sync(tok, {
      journal: [entry('j1', 1)],
      meditations: [{ id: 'm1', passage: { bookId: 'JHN', chapter: 1, verse: 1, verseEnd: 5 }, answers: { observation: 'La Parole' }, createdAt: t(0), updatedAt: t(1) }],
    });
    expect(s1.stats).toEqual({ applied: 2, rejected: 0 });
    expect(s1.journal).toEqual([]); // rien de nouveau pour lui
    expect(Number(s1.cursor)).toBeGreaterThan(0);

    // Appareil 2 : première synchronisation → reçoit tout.
    const s2 = await sync(tok, {});
    expect(s2.journal.map((j) => j.id)).toEqual(['j1']);
    expect(s2.meditations[0]).toMatchObject({ id: 'm1', answers: { observation: 'La Parole' }, status: 'draft' });

    // Appareil 2 modifie, appareil 1 reçoit la modification au tour suivant.
    const s3 = await sync(tok, { cursor: s2.cursor, journal: [entry('j1', 5, { title: 'Modifié sur l’appareil 2' })] });
    expect(s3.stats.applied).toBe(1);
    const s4 = await sync(tok, { cursor: s1.cursor });
    expect(s4.journal).toEqual([expect.objectContaining({ id: 'j1', title: 'Modifié sur l’appareil 2' })]);

    // Suppression sur l'appareil 1 → pierre tombale reçue par l'appareil 2, contenu effacé.
    await sync(tok, { cursor: s4.cursor, journal: [entry('j1', 9, { deleted: true })] });
    const s5 = await sync(tok, { cursor: s3.cursor });
    expect(s5.journal).toEqual([expect.objectContaining({ id: 'j1', deleted: true, title: '', body: '' })]);

    // Et l'entrée disparaît de l'API REST.
    const list = await http.get('/v1/journal').set('authorization', `Bearer ${tok}`).expect(200);
    expect(list.body.data).toEqual([]);
  });

  it('applique « la dernière modification gagne » et renvoie la version retenue', async () => {
    const tok = await token('sync-conflit@example.org');
    await sync(tok, { journal: [entry('c1', 10, { title: 'Version récente' })] });

    const res = await sync(tok, { journal: [entry('c1', 3, { title: 'Version ancienne' })] });
    expect(res.stats).toEqual({ applied: 0, rejected: 1 });
    expect(res.journal).toEqual([expect.objectContaining({ id: 'c1', title: 'Version récente' })]);

    // À horodatage égal (renvoi de la même version), rien n'est appliqué ni refusé.
    const again = await sync(tok, { journal: [entry('c1', 10, { title: 'Version récente' })] });
    expect(again.stats).toEqual({ applied: 0, rejected: 0 });
  });

  it('relie API REST et synchronisation', async () => {
    const tok = await token('sync-rest@example.org');
    const auth = { authorization: `Bearer ${tok}` };
    const first = await sync(tok, {});

    const created = await http.post('/v1/journal').set(auth).send({ title: 'Créée en REST', body: 'via le web' }).expect(201);
    const s = await sync(tok, { cursor: first.cursor });
    expect(s.journal).toEqual([expect.objectContaining({ id: created.body.id, title: 'Créée en REST' })]);

    await http.delete(`/v1/journal/${created.body.id}`).set(auth).expect(204);
    const s2 = await sync(tok, { cursor: s.cursor });
    expect(s2.journal).toEqual([expect.objectContaining({ id: created.body.id, deleted: true })]);
  });

  it('isole les utilisateurs et valide les entrées', async () => {
    const a = await token('sync-iso-a@example.org');
    const b = await token('sync-iso-b@example.org');
    await sync(a, { journal: [entry('partage', 1, { title: 'Privé de A' })] });

    // B utilise le même identifiant d'appareil : il crée SA propre entrée, sans toucher celle de A.
    const sb = await sync(b, { journal: [entry('partage', 2, { title: 'Privé de B' })] });
    expect(sb.stats.applied).toBe(1);
    const sa = await sync(a, {});
    expect(sa.journal).toEqual([expect.objectContaining({ title: 'Privé de A' })]);

    const bad = await http.post('/v1/sync').set('authorization', `Bearer ${a}`).send({ cursor: 'abc' }).expect(400);
    expect(bad.body.error.code).toBe('INVALID_CURSOR');
    await http
      .post('/v1/sync')
      .set('authorization', `Bearer ${a}`)
      .send({ journal: [{ id: 'x', createdAt: 'hier', updatedAt: t(1) }] })
      .expect(400);
    await http.post('/v1/sync').send({}).expect(401);
  });
});
