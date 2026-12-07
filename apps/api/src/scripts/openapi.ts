import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createApp } from '../app';

/** Écrit apps/api/openapi.json (contrat versionné, utilisable pour générer des clients). */
async function main() {
  const { app, document } = await createApp({ logger: false });
  const out = resolve(__dirname, '../../openapi.json');
  writeFileSync(out, JSON.stringify(document, null, 2) + '\n');
  await app.close();
  console.log(`OpenAPI écrit : ${out} (${Object.keys(document.paths).length} chemins)`);
}

main();
