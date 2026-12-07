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
    // Fonction serverless (Vercel) : un seul fichier ESM avec toutes les dépendances. NestJS 12 est publié
    // en ESM uniquement et certains paquets CommonJS (ex. @nestjs/throttler) le chargent avec require(),
    // ce que le chargeur de Vercel refuse : le bundle résout ces imports à la construction.
    entry: ['src/serverless.ts'],
    format: ['esm'],
    platform: 'node',
    target: 'node22',
    sourcemap: true,
    shims: true,
    // Tout est intégré, sauf les modules optionnels chargés à la demande par Nest / pg (absents à l'exécution).
    noExternal: [/.*/],
    esbuildOptions(o) {
      o.external = [
        '@nestjs/microservices',
        '@nestjs/microservices/*',
        '@nestjs/websockets',
        '@nestjs/websockets/*',
        '@nestjs/platform-fastify',
        'class-transformer',
        'class-transformer/*',
        'class-validator',
        '@fastify/static',
        'pg-native',
        '@electric-sql/pglite',
        '@electric-sql/pglite/*',
      ];
    },
    banner: { js: "import { createRequire as __berea_cr } from 'node:module'; const require = __berea_cr(import.meta.url);" },
  },
]);
