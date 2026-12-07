import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { SyncJournalChange, SyncMeditationChange, SyncResponse } from '@berea/shared';
import { and, eq, gt, inArray, max } from 'drizzle-orm';

import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { journalEntries, meditations, nextChangeSeq } from '../db/schema';

type JournalRow = typeof journalEntries.$inferSelect;
type MeditationRow = typeof meditations.$inferSelect;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const journalOut = (r: JournalRow): SyncJournalChange => ({
  id: r.clientId,
  kind: r.kind as SyncJournalChange['kind'],
  title: r.title,
  body: r.body,
  tags: r.tags,
  references: r.references,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
  ...(r.deletedAt ? { deleted: true } : {}),
});

const meditationOut = (r: MeditationRow): SyncMeditationChange => ({
  id: r.clientId,
  passage: r.passage ?? null,
  answers: r.answers,
  references: r.references,
  tags: r.tags,
  status: r.status as SyncMeditationChange['status'],
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
  ...(r.deletedAt ? { deleted: true } : {}),
});

/** Contenu stocké pour une modification : une suppression est vidée de son contenu (minimisation). */
const journalValues = (c: SyncJournalChange) =>
  c.deleted
    ? { kind: c.kind, title: '', body: '', tags: [], references: [], deletedAt: new Date(c.updatedAt) }
    : { kind: c.kind, title: c.title, body: c.body, tags: c.tags, references: c.references, deletedAt: null };

const meditationValues = (c: SyncMeditationChange) =>
  c.deleted
    ? { passage: null, answers: {}, references: [], tags: [], status: c.status, deletedAt: new Date(c.updatedAt) }
    : { passage: c.passage, answers: c.answers, references: c.references, tags: c.tags, status: c.status, deletedAt: null };

/**
 * Synchronisation hors ligne d'abord, par entité :
 * - le client envoie ses modifications depuis la dernière synchronisation (pierres tombales comprises) ;
 * - règle « la dernière modification gagne » sur `updatedAt` (horodatage de l'appareil) ;
 * - le serveur renvoie ce qui a changé depuis le curseur (séquence `sync_seq`, indépendante des horloges)
 *   et, pour chaque modification refusée, la version qu'il a retenue.
 */
@Injectable()
export class SyncService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async sync(userId: string, req: { cursor?: string; journal: SyncJournalChange[]; meditations: SyncMeditationChange[] }): Promise<SyncResponse> {
    const since = this.parseCursor(req.cursor);
    let applied = 0;
    const rejectedJournal: JournalRow[] = [];
    const rejectedMeditations: MeditationRow[] = [];
    const appliedJournal = new Set<string>();
    const appliedMeditations = new Set<string>();

    await this.db.transaction(async (tx) => {
      // Journal
      const jExisting = await this.existing(tx, journalEntries, userId, req.journal.map((c) => c.id));
      for (const c of dedupe(req.journal)) {
        const current = jExisting.get(c.id) as JournalRow | undefined;
        const decision = decide(current, c);
        if (decision === 'insert') {
          await tx.insert(journalEntries).values({ userId, clientId: c.id, ...journalValues(c), createdAt: new Date(c.createdAt), updatedAt: new Date(c.updatedAt) });
        } else if (decision === 'update') {
          await tx
            .update(journalEntries)
            .set({ ...journalValues(c), updatedAt: new Date(c.updatedAt), changeSeq: nextChangeSeq })
            .where(eq(journalEntries.id, current!.id));
        } else if (decision === 'reject') {
          rejectedJournal.push(current!);
          continue;
        }
        if (decision !== 'same') applied++;
        appliedJournal.add(c.id);
      }

      // Méditations
      const mExisting = await this.existing(tx, meditations, userId, req.meditations.map((c) => c.id));
      for (const c of dedupe(req.meditations)) {
        const current = mExisting.get(c.id) as MeditationRow | undefined;
        const decision = decide(current, c);
        if (decision === 'insert') {
          await tx.insert(meditations).values({ userId, clientId: c.id, ...meditationValues(c), createdAt: new Date(c.createdAt), updatedAt: new Date(c.updatedAt) });
        } else if (decision === 'update') {
          await tx
            .update(meditations)
            .set({ ...meditationValues(c), updatedAt: new Date(c.updatedAt), changeSeq: nextChangeSeq })
            .where(eq(meditations.id, current!.id));
        } else if (decision === 'reject') {
          rejectedMeditations.push(current!);
          continue;
        }
        if (decision !== 'same') applied++;
        appliedMeditations.add(c.id);
      }
    });

    const [jChanged, mChanged, cursor] = await Promise.all([
      this.db.select().from(journalEntries).where(and(eq(journalEntries.userId, userId), gt(journalEntries.changeSeq, since))),
      this.db.select().from(meditations).where(and(eq(meditations.userId, userId), gt(meditations.changeSeq, since))),
      this.currentCursor(userId),
    ]);

    // Ce que le client vient d'envoyer et qui a été retenu n'est pas renvoyé (il l'a déjà).
    const journal = mergeById([...jChanged.filter((r) => !appliedJournal.has(r.clientId)), ...rejectedJournal]).map(journalOut);
    const meds = mergeById([...mChanged.filter((r) => !appliedMeditations.has(r.clientId)), ...rejectedMeditations]).map(meditationOut);

    return { cursor: String(cursor), journal, meditations: meds, stats: { applied, rejected: rejectedJournal.length + rejectedMeditations.length } };
  }

  private parseCursor(cursor?: string): number {
    if (!cursor) return 0;
    if (!/^\d{1,18}$/.test(cursor)) throw new BadRequestException({ code: 'INVALID_CURSOR', message: 'Curseur de synchronisation invalide.' });
    return Number(cursor);
  }

  private async existing(tx: Tx, table: typeof journalEntries | typeof meditations, userId: string, ids: string[]) {
    const map = new Map<string, JournalRow | MeditationRow>();
    if (!ids.length) return map;
    const rows = await tx
      .select()
      .from(table)
      .where(and(eq(table.userId, userId), inArray(table.clientId, [...new Set(ids)])));
    for (const r of rows) map.set(r.clientId, r);
    return map;
  }

  private async currentCursor(userId: string) {
    const [[j], [m]] = await Promise.all([
      this.db.select({ v: max(journalEntries.changeSeq) }).from(journalEntries).where(eq(journalEntries.userId, userId)),
      this.db.select({ v: max(meditations.changeSeq) }).from(meditations).where(eq(meditations.userId, userId)),
    ]);
    return Math.max(Number(j?.v ?? 0), Number(m?.v ?? 0));
  }
}

type Decision = 'insert' | 'update' | 'same' | 'reject';

/** La dernière modification gagne ; à égalité, la version du serveur est conservée. */
function decide(current: { updatedAt: Date } | undefined, change: { updatedAt: string }): Decision {
  if (!current) return 'insert';
  const incoming = new Date(change.updatedAt).getTime();
  const stored = current.updatedAt.getTime();
  if (incoming > stored) return 'update';
  return incoming === stored ? 'same' : 'reject';
}

/** Si le même identifiant figure plusieurs fois, seule la version la plus récente compte. */
function dedupe<T extends { id: string; updatedAt: string }>(changes: T[]): T[] {
  const byId = new Map<string, T>();
  for (const c of changes) {
    const prev = byId.get(c.id);
    if (!prev || new Date(c.updatedAt) > new Date(prev.updatedAt)) byId.set(c.id, c);
  }
  return [...byId.values()];
}

function mergeById<T extends { id: string }>(rows: T[]): T[] {
  return [...new Map(rows.map((r) => [r.id, r])).values()];
}
