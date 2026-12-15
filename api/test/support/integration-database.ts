import { Slot } from '../../src/scheduling/domain/entities/slot.js';
import { TimeRange } from '../../src/scheduling/domain/value-objects/time-range.js';
import { PrismaConnection } from '../../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';

const REQUIRED_DATABASE_SUFFIX = '_test';
const DEFAULT_SLOT_DURATION_IN_MINUTES = 45;

/**
 * Les suites d'intégration tronquent les tables entre chaque cas. Exiger un nom
 * de base suffixé évite de vider la base de développement si `DATABASE_URL`
 * traîne encore dans l'environnement du shell.
 */
export function integrationDatabaseUrl(): string {
  const url = process.env['DATABASE_URL']?.trim() ?? '';

  if (url === '') {
    throw new Error(
      `DATABASE_URL est requis : une base PostgreSQL jetable dont le nom se termine par « ${REQUIRED_DATABASE_SUFFIX} ».`,
    );
  }

  const database = new URL(url).pathname.replace(/^\//, '');
  if (!database.endsWith(REQUIRED_DATABASE_SUFFIX)) {
    throw new Error(
      `La base « ${database} » n'est pas suffixée par « ${REQUIRED_DATABASE_SUFFIX} » : refus de la tronquer.`,
    );
  }

  return url;
}

export function openTestConnection(): PrismaConnection {
  return new PrismaConnection(integrationDatabaseUrl());
}

/** `CASCADE` suit la clé étrangère : les réservations partent avec les créneaux. */
export async function truncateAll(connection: PrismaConnection): Promise<void> {
  await connection.client.$executeRawUnsafe('TRUNCATE TABLE "slots", "bookings" CASCADE');
}

export function slotAt(
  startsAt: string,
  durationInMinutes = DEFAULT_SLOT_DURATION_IN_MINUTES,
): Slot {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + durationInMinutes * 60_000);

  return Slot.open(TimeRange.create(start, end));
}
