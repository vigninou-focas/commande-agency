import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  AGENDA_HORIZON_IN_DAYS,
  FillAgenda,
  SALON_OPENING_HOURS,
  type FillAgendaReport,
} from '../src/scheduling/application/use-cases/fill-agenda.use-case.js';
import { SlotPlanner } from '../src/scheduling/domain/services/slot-planner.js';
import { Customer } from '../src/scheduling/domain/value-objects/customer.js';
import { PrismaSlotRepository } from '../src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.js';
import { openTestConnection, truncateAll } from './support/integration-database.js';

const FIRST_DAY = new Date(2026, 11, 14, 0, 0, 0, 0);
const SUNDAY = 0;

/**
 * Le remplissage exécuté par `src/seed.ts` : la même classe, avec les mêmes
 * horaires, branchée sur le dépôt Prisma plutôt que sur le conteneur NestJS.
 */
describe("Remplissage de l'agenda sur PostgreSQL", () => {
  const connection = openTestConnection();
  const slots = new PrismaSlotRepository(connection);
  const fillAgenda = new FillAgenda(slots, SALON_OPENING_HOURS);
  const planner = new SlotPlanner(SALON_OPENING_HOURS);
  const planned = planner.plan(FIRST_DAY, AGENDA_HORIZON_IN_DAYS);

  function fill(): Promise<FillAgendaReport> {
    return fillAgenda.execute(FIRST_DAY, AGENDA_HORIZON_IN_DAYS);
  }

  beforeAll(async () => {
    await connection.client.$connect();
  });

  afterAll(async () => {
    await connection.client.$disconnect();
  });

  beforeEach(async () => {
    await truncateAll(connection);
  });

  it('ouvre tous les créneaux planifiés', async () => {
    const report = await fill();

    expect(report).toEqual({ created: planned.length, alreadyPresent: 0 });
    expect(await connection.client.slot.count()).toBe(planned.length);
  });

  it('ne crée rien de plus quand on le relance', async () => {
    await fill();
    const report = await fill();

    expect(report).toEqual({ created: 0, alreadyPresent: planned.length });
    expect(await connection.client.slot.count()).toBe(planned.length);
  });

  it("n'introduit aucun doublon d'heure de début", async () => {
    await fill();
    await fill();

    // Dernier filet : si l'index unique sur starts_at venait à disparaître du
    // schéma, le doublon se verrait quand même ici.
    const duplicates = await connection.client.$queryRaw<{ startsAt: Date }[]>`
      SELECT starts_at AS "startsAt" FROM slots GROUP BY starts_at HAVING count(*) > 1
    `;

    expect(duplicates).toEqual([]);
  });

  it('laisse intactes les réservations déjà posées', async () => {
    await fill();
    const [first] = await slots.search({});
    if (first === undefined) {
      throw new Error("L'agenda est resté vide.");
    }

    first.book(Customer.create('Awa Diallo', 'awa@example.com'), FIRST_DAY);
    await slots.save(first);

    await fill();

    const stored = await slots.findById(first.id);
    expect(stored?.booking?.customer.email.value).toBe('awa@example.com');
    expect(await connection.client.booking.count()).toBe(1);
  });

  it("respecte les horaires d'ouverture après l'aller-retour en base", async () => {
    await fill();
    const stored = await slots.search({});

    for (const slot of stored) {
      const startsAt = slot.period.startsAt;
      const endsAt = slot.period.endsAt;

      expect(startsAt.getDay()).not.toBe(SUNDAY);
      expect(startsAt.getHours()).toBeGreaterThanOrEqual(SALON_OPENING_HOURS.opensAtHour);
      expect(endsAt.getHours() * 60 + endsAt.getMinutes()).toBeLessThanOrEqual(
        SALON_OPENING_HOURS.closesAtHour * 60,
      );
      expect(slot.period.durationInMinutes).toBe(SALON_OPENING_HOURS.slotDurationInMinutes);
    }
  });
});
