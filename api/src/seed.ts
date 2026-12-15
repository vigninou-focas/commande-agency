import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  AGENDA_HORIZON_IN_DAYS,
  FillAgenda,
  SALON_OPENING_HOURS,
} from './scheduling/application/use-cases/fill-agenda.use-case.js';
import { SlotRepository } from './scheduling/domain/repositories/slot.repository.js';

/**
 * Remplit l'agenda sur deux semaines. Le script est rejouable : seuls les
 * créneaux dont l'heure de début n'existe pas encore sont créés.
 */
async function seed(): Promise<void> {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(AppModule, {
    // Le compte rendu passe par le logger : le museler priverait la commande
    // de toute confirmation.
    logger: ['error', 'warn', 'log'],
  });

  try {
    const fillAgenda = new FillAgenda(app.get(SlotRepository), SALON_OPENING_HOURS);
    const report = await fillAgenda.execute(new Date(), AGENDA_HORIZON_IN_DAYS);

    logger.log(
      `${report.created} créneau(x) ajouté(s), ${report.alreadyPresent} déjà présent(s).`,
    );
  } finally {
    await app.close();
  }
}

await seed();
