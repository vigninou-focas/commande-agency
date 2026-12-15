import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { SlotRepository } from './scheduling/domain/repositories/slot.repository.js';
import {
  SlotPlanner,
  type OpeningHours,
} from './scheduling/domain/services/slot-planner.js';

/** Horaires du salon, dans le fuseau du serveur. */
const OPENING_HOURS: OpeningHours = {
  opensAtHour: 9,
  closesAtHour: 18,
  slotDurationInMinutes: 45,
  closedWeekdays: [0], // fermé le dimanche
};

const DAYS_TO_PLAN = 14;

/**
 * Remplit l'agenda sur deux semaines. Le script est rejouable : seuls les
 * créneaux dont l'heure de début n'existe pas encore sont créés.
 */
async function seed(): Promise<void> {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const slots = app.get(SlotRepository);
    const today = new Date();
    const planned = new SlotPlanner(OPENING_HOURS).plan(today, DAYS_TO_PLAN);

    const lastPlanned = planned.at(-1);
    const existing = await slots.search({
      from: planned[0]?.period.startsAt,
      to: lastPlanned?.period.startsAt,
    });
    const alreadyPlanned = new Set(
      existing.map((slot) => slot.period.startsAt.getTime()),
    );

    const missing = planned.filter(
      (slot) => !alreadyPlanned.has(slot.period.startsAt.getTime()),
    );

    for (const slot of missing) {
      await slots.save(slot);
    }

    logger.log(
      `${missing.length} créneau(x) ajouté(s), ${alreadyPlanned.size} déjà présent(s).`,
    );
  } finally {
    await app.close();
  }
}

await seed();
