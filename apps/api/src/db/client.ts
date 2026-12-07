import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { Pool } from 'pg';

import * as schema from './schema';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseHandle {
  db: Db;
  kind: 'postgres' | 'pglite';
  migrate: () => Promise<void>;
  close: () => Promise<void>;
}

function migrationsFolder(): string {
  const candidates = [resolve(__dirname, '../drizzle'), resolve(__dirname, '../../drizzle'), resolve(process.cwd(), 'drizzle')];
  const found = candidates.find((p) => existsSync(resolve(p, 'meta/_journal.json')));
  if (!found) throw new Error(`Dossier de migrations introuvable (cherché : ${candidates.join(', ')})`);
  return found;
}

/**
 * - `DATABASE_URL` défini → PostgreSQL (Neon en préprod / prod, une branche Neon par environnement).
 * - sinon → PGlite embarqué (en mémoire, ou persistant dans `PGLITE_DIR`) pour le dev et les tests.
 */
export function createDatabase(opts: { url?: string; pgliteDir?: string } = {}): DatabaseHandle {
  const url = opts.url ?? process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzlePg(pool, { schema }) as unknown as Db;
    return {
      db,
      kind: 'postgres',
      migrate: () => migratePg(drizzlePg(pool), { migrationsFolder: migrationsFolder() }),
      close: () => pool.end(),
    };
  }
  const client = new PGlite(opts.pgliteDir ?? process.env.PGLITE_DIR ?? undefined);
  const db = drizzlePglite(client, { schema }) as unknown as Db;
  return {
    db,
    kind: 'pglite',
    migrate: () => migratePglite(drizzlePglite(client), { migrationsFolder: migrationsFolder() }),
    close: () => client.close(),
  };
}
