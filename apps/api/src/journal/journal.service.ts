import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JournalEntryInput, Page } from '@berea/shared';
import { randomUUID } from 'node:crypto';

import { and, count, desc, eq, ilike, isNull, or, type SQL } from 'drizzle-orm';

import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { journalEntries, nextChangeSeq } from '../db/schema';

type Entry = typeof journalEntries.$inferSelect;
const toDto = ({ userId: _u, changeSeq: _s, deletedAt: _d, ...e }: Entry) => ({ ...e, createdAt: e.createdAt.toISOString(), updatedAt: e.updatedAt.toISOString() });
export type JournalEntryDto = ReturnType<typeof toDto>;

/**
 * Journal privé : chaque requête est filtrée par propriétaire côté serveur (§5.7, §16).
 * Un identifiant appartenant à un autre utilisateur répond 404 (pas de fuite d'existence).
 */
@Injectable()
export class JournalService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(userId: string, opts: { limit: number; offset: number; q?: string; kind?: string }): Promise<Page<JournalEntryDto>> {
    const filters: SQL[] = [eq(journalEntries.userId, userId), isNull(journalEntries.deletedAt)];
    if (opts.kind) filters.push(eq(journalEntries.kind, opts.kind));
    if (opts.q) {
      const needle = `%${opts.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
      filters.push(or(ilike(journalEntries.title, needle), ilike(journalEntries.body, needle))!);
    }
    const where = and(...filters);
    const [rows, [{ total }]] = await Promise.all([
      this.db.select().from(journalEntries).where(where).orderBy(desc(journalEntries.updatedAt)).limit(opts.limit).offset(opts.offset),
      this.db.select({ total: count() }).from(journalEntries).where(where),
    ]);
    return { data: rows.map(toDto), page: { limit: opts.limit, offset: opts.offset, total } };
  }

  async get(userId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId), isNull(journalEntries.deletedAt)));
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
    return toDto(row);
  }

  async create(userId: string, input: JournalEntryInput) {
    const id = randomUUID();
    const [row] = await this.db.insert(journalEntries).values({ ...input, id, clientId: id, userId }).returning();
    return toDto(row);
  }

  async update(userId: string, id: string, patch: Partial<JournalEntryInput>) {
    const [row] = await this.db
      .update(journalEntries)
      .set({ ...patch, updatedAt: new Date(), changeSeq: nextChangeSeq })
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId), isNull(journalEntries.deletedAt)))
      .returning();
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
    return toDto(row);
  }

  async remove(userId: string, id: string) {
    // Pierre tombale vidée de son contenu : la suppression se propage aux autres appareils.
    const rows = await this.db
      .update(journalEntries)
      .set({ title: '', body: '', tags: [], references: [], deletedAt: new Date(), updatedAt: new Date(), changeSeq: nextChangeSeq })
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId), isNull(journalEntries.deletedAt)))
      .returning({ id: journalEntries.id });
    if (!rows.length) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
  }
}
