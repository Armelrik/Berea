import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JournalEntryInput, Page } from '@berea/shared';
import { and, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm';

import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { journalEntries } from '../db/schema';

type Entry = typeof journalEntries.$inferSelect;
const toDto = ({ userId: _u, ...e }: Entry) => ({ ...e, createdAt: e.createdAt.toISOString(), updatedAt: e.updatedAt.toISOString() });
export type JournalEntryDto = ReturnType<typeof toDto>;

/**
 * Journal privé : chaque requête est filtrée par propriétaire côté serveur (§5.7, §16).
 * Un identifiant appartenant à un autre utilisateur répond 404 (pas de fuite d'existence).
 */
@Injectable()
export class JournalService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(userId: string, opts: { limit: number; offset: number; q?: string; kind?: string }): Promise<Page<JournalEntryDto>> {
    const filters: SQL[] = [eq(journalEntries.userId, userId)];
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
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId)));
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
    return toDto(row);
  }

  async create(userId: string, input: JournalEntryInput) {
    const [row] = await this.db.insert(journalEntries).values({ ...input, userId }).returning();
    return toDto(row);
  }

  async update(userId: string, id: string, patch: Partial<JournalEntryInput>) {
    const [row] = await this.db
      .update(journalEntries)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId)))
      .returning();
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
    return toDto(row);
  }

  async remove(userId: string, id: string) {
    const rows = await this.db
      .delete(journalEntries)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId)))
      .returning({ id: journalEntries.id });
    if (!rows.length) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Entrée introuvable.' });
  }
}
