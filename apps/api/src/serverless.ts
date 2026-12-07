import type { IncomingMessage, ServerResponse } from 'node:http';

import { createApp } from './app';

/**
 * Point d'entrée serverless (Vercel) : l'application Nest est initialisée une fois par instance
 * (migrations idempotentes au démarrage à froid), puis réutilisée pour les requêtes suivantes.
 */
type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let ready: Promise<Handler> | undefined;

async function init(): Promise<Handler> {
  // En production, jamais de base embarquée en mémoire : les données seraient perdues.
  if (process.env.VERCEL && !process.env.DATABASE_URL) throw new Error('DATABASE_URL manquante : configurez la branche Neon de cet environnement.');
  const { app } = await createApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as Handler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  ready ??= init().catch((e) => {
    ready = undefined; // nouvel essai à la requête suivante
    throw e;
  });
  (await ready)(req, res);
}
