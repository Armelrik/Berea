import type { JournalEntry, Meditation, SyncJournalChange, SyncMeditationChange, SyncResponse } from '@berea/shared';

import type { AppState, SyncState } from './store';

/**
 * Logique pure de synchronisation (sans React ni réseau), pour pouvoir la tester isolément.
 *
 * Règles :
 * - on envoie les enregistrements modifiés localement (`pending`), ou tout le contenu lors de la
 *   première synchronisation avec un compte (curseur nul) ;
 * - « la dernière modification gagne » sur `updatedAt`, côté serveur comme côté appareil ;
 * - une suppression voyage sous forme de pierre tombale (`deleted: true`).
 */

export const MAX_BATCH = 500;

export interface Outgoing {
  journal: SyncJournalChange[];
  meditations: SyncMeditationChange[];
}

const journalChange = (j: JournalEntry): SyncJournalChange => ({
  id: j.id,
  createdAt: j.createdAt,
  updatedAt: j.updatedAt,
  kind: j.kind,
  title: j.title.slice(0, 200),
  body: j.body.slice(0, 50_000),
  tags: j.tags.slice(0, 20),
  references: j.references.slice(0, 50),
});

const meditationChange = (m: Meditation): SyncMeditationChange => ({
  id: m.id,
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
  passage: m.passage ?? null,
  answers: m.answers,
  references: m.references.slice(0, 50),
  tags: m.tags.slice(0, 20),
  status: m.status,
});

/** Changements locaux à envoyer. */
export function collectOutgoing(s: AppState): Outgoing {
  const all = s.sync.cursor === null;
  const pj = new Set(s.sync.pending.journal);
  const pm = new Set(s.sync.pending.meditations);
  const journal = s.journal.filter((j) => all || pj.has(j.id)).map(journalChange);
  const meditations = s.meditations.filter((m) => all || pm.has(m.id)).map(meditationChange);
  // Pierres tombales : aucun contenu n'est envoyé pour un élément supprimé.
  for (const [id, at] of Object.entries(s.sync.tombstones.journal))
    journal.push({ id, createdAt: at, updatedAt: at, deleted: true, kind: 'note', title: '', body: '', tags: [], references: [] });
  for (const [id, at] of Object.entries(s.sync.tombstones.meditations))
    meditations.push({ id, createdAt: at, updatedAt: at, deleted: true, passage: null, answers: {}, references: [], tags: [], status: 'draft' });
  return { journal, meditations };
}

export function hasPending(sync: SyncState): boolean {
  return (
    sync.cursor === null ||
    sync.pending.journal.length > 0 ||
    sync.pending.meditations.length > 0 ||
    Object.keys(sync.tombstones.journal).length > 0 ||
    Object.keys(sync.tombstones.meditations).length > 0
  );
}

/** Découpe l'envoi en lots acceptés par l'API. */
export function batches(out: Outgoing): Outgoing[] {
  const n = Math.max(1, Math.ceil(Math.max(out.journal.length, out.meditations.length) / MAX_BATCH));
  return Array.from({ length: n }, (_, i) => ({
    journal: out.journal.slice(i * MAX_BATCH, (i + 1) * MAX_BATCH),
    meditations: out.meditations.slice(i * MAX_BATCH, (i + 1) * MAX_BATCH),
  }));
}

interface Local {
  updatedAt: string;
}

/**
 * Fusionne une collection : retire des `pending` ce qui a été envoyé sans être remodifié entre-temps,
 * puis applique les versions distantes plus récentes que la version locale (ou que sa suppression).
 */
function mergeKind<L extends Local & { id: string }, R extends { id: string; updatedAt: string; deleted?: boolean }>(
  items: L[],
  pending: string[],
  tombstones: Record<string, string>,
  sent: { id: string; updatedAt: string; deleted?: boolean }[],
  remote: R[],
  toLocal: (r: R) => L | null,
) {
  const byId = new Map(items.map((x) => [x.id, x]));
  const pend = new Set(pending);
  const tombs = { ...tombstones };

  // 1. Accusé de réception : seulement si l'enregistrement n'a pas changé depuis l'envoi.
  for (const c of sent) {
    const current = c.deleted ? tombs[c.id] : byId.get(c.id)?.updatedAt;
    if (current === c.updatedAt) {
      pend.delete(c.id);
      if (c.deleted) delete tombs[c.id];
    }
  }

  // 2. Versions distantes : la plus récente gagne.
  const ms = (iso: string | undefined) => (iso ? Date.parse(iso) : -Infinity);
  for (const r of remote) {
    const localAt = Math.max(ms(byId.get(r.id)?.updatedAt), ms(tombs[r.id]));
    if (ms(r.updatedAt) <= localAt) continue;
    pend.delete(r.id);
    delete tombs[r.id];
    const next = r.deleted ? null : toLocal(r);
    if (next) byId.set(r.id, next);
    else byId.delete(r.id);
  }

  const list = [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { list, pending: [...pend], tombstones: tombs };
}

/** Applique la réponse du serveur à l'état local. */
export function applySyncResult(s: AppState, sent: Outgoing, res: SyncResponse, at: string): AppState {
  const j = mergeKind(s.journal, s.sync.pending.journal, s.sync.tombstones.journal, sent.journal, res.journal, (r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    tags: r.tags,
    references: r.references,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
  const m = mergeKind(s.meditations, s.sync.pending.meditations, s.sync.tombstones.meditations, sent.meditations, res.meditations, (r) =>
    // Une méditation sans passage (créée ailleurs) n'est pas affichable dans l'application.
    r.passage
      ? { id: r.id, passage: r.passage, answers: r.answers, references: r.references, tags: r.tags, status: r.status, createdAt: r.createdAt, updatedAt: r.updatedAt }
      : null,
  );
  return {
    ...s,
    journal: j.list,
    meditations: m.list,
    sync: {
      cursor: res.cursor,
      lastSyncAt: at,
      pending: { journal: j.pending, meditations: m.pending },
      tombstones: { journal: j.tombstones, meditations: m.tombstones },
    },
  };
}
