import { defineConfig } from 'vitest/config';

/**
 * Suites de bout en bout : elles démarrent l'application complète, dépôts
 * Prisma remplacés par leurs équivalents en mémoire, donc sans PostgreSQL.
 * L'environnement est validé dès l'import d'`AppModule`, avant le moindre hook
 * de test : le déclarer ici est le seul endroit assez tôt pour que la suite
 * tourne sans fichier `.env`.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      // Jamais ouverte : la connexion réelle est remplacée par un faux.
      DATABASE_URL: 'postgresql://salon:salon@localhost:5432/salon',
      // Un relais déclaré, comme en production derrière un reverse proxy.
      TRUSTED_PROXY_HOPS: '1',
    },
  },
});
