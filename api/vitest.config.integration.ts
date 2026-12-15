import { defineConfig } from 'vitest/config';

/**
 * Suites d'intégration : elles parlent à un vrai PostgreSQL et sont tenues à
 * l'écart de `npm test`, qui doit rester exécutable sans base. `DATABASE_URL`
 * doit désigner une base jetable dont le nom se termine par « _test », car les
 * tables sont tronquées entre chaque cas. Par exemple :
 *
 *   docker run -d --name salon-tests -e POSTGRES_USER=salon \
 *     -e POSTGRES_PASSWORD=salon -e POSTGRES_DB=salon_test \
 *     -p 127.0.0.1:55432:5432 postgres:17-alpine
 *   export DATABASE_URL="postgresql://salon:salon@127.0.0.1:55432/salon_test?schema=public"
 *   npm run db:deploy && npm run test:integration
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.integration-spec.ts'],
    // Les fichiers partagent la même base et tronquent les tables : les laisser
    // tourner en parallèle les ferait se vider mutuellement sous les pieds.
    fileParallelism: false,
  },
});
