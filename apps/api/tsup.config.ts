import { defineConfig } from 'tsup';

// Bundles incluant @berea/shared (source TypeScript), dépendances npm externes.
export default defineConfig([
  {
    // Serveur classique et script de migration (CommonJS).
    entry: ['src/main.ts', 'src/db/migrate.ts'],
    format: ['cjs'],
    platform: 'node',
    target: 'node22',
    sourcemap: true,
    clean: true,
    noExternal: ['@berea/shared'],
  },
  {
    // Fonction serverless (Vercel) : ESM, car NestJS 12 est publié en ESM uniquement.
    entry: ['src/serverless.ts'],
    format: ['esm'],
    platform: 'node',
    target: 'node22',
    sourcemap: true,
    shims: true,
    noExternal: ['@berea/shared'],
  },
]);
