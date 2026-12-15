import { Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client.js';

/**
 * Enveloppe le client Prisma plutôt que d'en hériter : seule la couche
 * persistance manipule l'ORM, le reste de l'application l'ignore.
 */
export class PrismaConnection implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaConnection.name);

  readonly client: PrismaClient;

  constructor(connectionString: string) {
    this.client = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.client.$connect();
    this.logger.log('Connexion à PostgreSQL établie');
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}
