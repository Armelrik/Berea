import { createDatabase } from './client';
import { seedReferenceData } from './seed';

/** `npm run db:migrate -w @berea/api` — applique les migrations puis les données de référence. */
async function main() {
  const handle = createDatabase();
  await handle.migrate();
  const { verses } = await seedReferenceData(handle.db);
  console.log(`Migrations appliquées (${handle.kind}). Versets disponibles : ${verses}.`);
  await handle.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
