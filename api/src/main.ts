import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { parseCorsOrigins } from './config/environment.js';
import { ApiExceptionFilter } from './shared/presentation/api-exception.filter.js';

/** Une réservation tient en quelques centaines d'octets. */
const MAX_BODY_SIZE = '16kb';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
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
  app.enableShutdownHooks();

  const port = config.get<number>('PORT') ?? 3000;
  await app.listen(port, '0.0.0.0');

  new Logger('Bootstrap').log(`API disponible sur le port ${port}`);
}

await bootstrap();
