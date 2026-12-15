import { writeFile } from 'node:fs/promises';

/**
 * Écrit le contrat dans `openapi.json`, versionné à la racine de l'API : une
 * modification de route apparaît alors en revue, comme n'importe quel autre
 * changement de code.
 *
 * Aucune base n'est nécessaire, et c'est voulu : la CI doit pouvoir vérifier
 * que le contrat publié correspond au code sans monter de service. Le client
 * Prisma n'ouvre sa connexion qu'à la première requête, et l'on n'en émet
 * aucune ; on construit le graphe de dépendances, on en extrait les routes,
 * puis on referme.
 *
 * Les valeurs ci-dessous ne servent qu'à satisfaire la validation de
 * configuration au démarrage. Elles ne désignent aucun service joignable.
 */
process.env['DATABASE_URL'] ??= 'postgresql://contrat:contrat@127.0.0.1:1/contrat?schema=public';
process.env['CORS_ORIGINS'] ??= 'http://localhost:5173';
process.env['NODE_ENV'] ??= 'development';

async function writeContract(): Promise<void> {
  // Importés dynamiquement : les valeurs ci-dessus doivent être posées avant
  // que le module de configuration ne lise l'environnement.
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('./app.module.js');
  const { buildOpenApiDocument } = await import('./openapi.js');

  const app = await NestFactory.create(AppModule, { logger: false });
  await app.init();

  const document = buildOpenApiDocument(app);
  await writeFile('openapi.json', `${JSON.stringify(document, null, 2)}\n`, 'utf8');

  await app.close();

  process.stdout.write(
    `openapi.json écrit — ${Object.keys(document.paths).length} chemins documentés\n`,
  );
}

await writeContract();
