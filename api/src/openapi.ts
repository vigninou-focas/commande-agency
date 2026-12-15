import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

/** Chemin de l'interface de documentation. Le contrat brut est servi à `/docs-json`. */
export const DOCUMENTATION_PATH = 'docs';

/**
 * Version du contrat, distincte de celle du dépôt : elle ne change qu'en cas
 * de rupture pour les clients.
 */
export const API_VERSION = '1.0.0';

const DESCRIPTION = `
Réservation de créneaux pour un salon de coiffure.

Trois routes suffisent au parcours complet : lire l'agenda, réserver, relire ses
réservations. Aucune authentification : le périmètre de l'exercice s'arrête à la
réservation d'un visiteur.

**Erreurs.** Toute réponse en échec porte la même forme — \`statusCode\`, \`code\`,
\`message\`. Branchez vos traitements sur \`code\`, qui est stable ; \`message\`
s'adresse à l'utilisateur et peut être reformulé.

**Horodatages.** Tout est échangé en UTC, au format ISO 8601. L'agenda est
construit sur les heures d'ouverture du salon en Europe/Paris, changements
d'heure compris.

**Quotas.** Les écritures et les lectures de réservations sont limitées par
client. Un dépassement renvoie 429.
`.trim();

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const configuration = new DocumentBuilder()
    .setTitle('Salon Éclat — API de réservation')
    .setDescription(DESCRIPTION)
    .setVersion(API_VERSION)
    .addTag('Créneaux', "L'agenda publié par le salon.")
    .addTag('Réservations', "Prise de rendez-vous et suivi.")
    .addServer('http://localhost:3000', 'Développement local')
    .build();

  return SwaggerModule.createDocument(app, configuration);
}

export function mountDocumentation(app: INestApplication): void {
  SwaggerModule.setup(DOCUMENTATION_PATH, app, buildOpenApiDocument(app), {
    customSiteTitle: 'Salon Éclat — API',
    swaggerOptions: {
      // Les routes sont repliées à l'ouverture : la page montre d'abord
      // l'inventaire, le détail se demande.
      docExpansion: 'list',
      defaultModelsExpandDepth: 0,
    },
  });
}
