import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { parseCorsOrigins } from './config/environment.js';
import { DOCUMENTATION_PATH, mountDocumentation } from './openapi.js';
import { ApiExceptionFilter } from './shared/presentation/api-exception.filter.js';

/** Une réservation tient en quelques centaines d'octets. */
const MAX_BODY_SIZE = '16kb';

/**
 * Configuration HTTP de l'application, partagée par le démarrage et par les
 * suites de bout en bout : dupliquée, elle laisserait les tests valider une
 * configuration que la production n'applique plus.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get(ConfigService);

  // L'API sert du JSON à des clients hébergés ailleurs : la politique
  // par défaut (same-origin) bloquerait l'interface web.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.useBodyParser('json', { limit: MAX_BODY_SIZE });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({ origin: parseCorsOrigins(config.get<string>('CORS_ORIGINS')) });

  // Swagger construit sa page avec des scripts et des styles en ligne. Plutôt
  // que d'assouplir la politique de toute l'API, on la réécrit pour ce seul
  // chemin : les routes de données gardent la politique stricte posée au-dessus.
  app.use(
    `/${DOCUMENTATION_PATH}`,
    helmet.contentSecurityPolicy({
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    }),
  );
  mountDocumentation(app);

  // Les quotas se comptent par client : sans ce réglage, toutes les requêtes
  // relayées par un proxy partagent l'adresse de la passerelle. Le nombre de
  // relais est déclaré plutôt que laissé à `true`, qui reviendrait à croire le
  // X-Forwarded-For annoncé par le client.
  app.set('trust proxy', config.get<number>('TRUSTED_PROXY_HOPS') ?? 0);
}
