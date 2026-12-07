import { defineConfig } from 'tsup';

// Bundle unique : inclut @berea/shared (source TypeScript), dépendances npm externes.
export default defineConfig({
  entry: ['src/main.ts', 'src/db/migrate.ts', 'src/serverless.ts'],
  format: ['cjs'],
  platform: 'node',
  target: 'node22',
  sourcemap: true,
  clean: true,
  noExternal: ['@berea/shared'],
});
