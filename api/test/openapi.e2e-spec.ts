import { readFile } from 'node:fs/promises';
import { Test } from '@nestjs/testing';
import type { OpenAPIObject } from '@nestjs/swagger';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { AppModule } from '../src/app.module.js';
import { PrismaConnection } from '../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';
import type { INestApplication } from '@nestjs/common';

/**
 * L'énoncé fixe trois routes. Ce tableau les relie au contrat publié : si une
 * route est renommée, déplacée ou perd un code de retour, la ligne
 * correspondante tombe, et le lien entre la demande et le code reste vérifiable
 * par une machine plutôt que par une relecture.
 */
const REQUIRED_BY_BRIEF = [
  { requirement: 'Lister les créneaux', path: '/slots', method: 'get', statuses: ['200'] },
  {
    requirement: 'Réserver un créneau, et refuser un créneau déjà pris',
    path: '/bookings',
    method: 'post',
    statuses: ['201', '409'],
  },
  {
    requirement: "Lister les réservations d'un client",
    path: '/bookings',
    method: 'get',
    statuses: ['200'],
  },
] as const;

describe('Contrat OpenAPI', () => {
  let app: INestApplication;
  let document: OpenAPIObject;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaConnection)
      .useValue({ client: null })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    document = buildOpenApiDocument(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(REQUIRED_BY_BRIEF)(
    '$requirement → $method $path',
    ({ path, method, statuses }) => {
      const operation = document.paths[path]?.[method as 'get' | 'post'];

      expect(operation, `${method.toUpperCase()} ${path} absent du contrat`).toBeDefined();

      for (const status of statuses) {
        expect(
          Object.keys(operation?.responses ?? {}),
          `${method.toUpperCase()} ${path} ne documente pas le code ${status}`,
        ).toContain(status);
      }
    },
  );

  it('décrit le conflit de créneau avec le corps d’erreur commun', () => {
    const conflict = document.paths['/bookings']?.post?.responses?.['409'];
    const schema = (conflict as { content?: Record<string, { schema?: { $ref?: string } }> })
      ?.content?.['application/json']?.schema;

    expect(schema?.$ref).toBe('#/components/schemas/ApiErrorResponse');
  });

  it('correspond au fichier openapi.json versionné', async () => {
    const published = await readFile('openapi.json', 'utf8');

    // Si cette assertion tombe, le code a changé sans que le contrat soit
    // régénéré : lancer `npm run openapi` et committer le résultat.
    expect(JSON.parse(published)).toEqual(JSON.parse(JSON.stringify(document)));
  });
});
