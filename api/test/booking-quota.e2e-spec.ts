import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { Clock } from '../src/shared/application/clock.js';
import { FixedClock } from '../src/shared/infrastructure/fixed-clock.js';
import { BookingQueries } from '../src/scheduling/application/ports/booking-queries.js';
import { Slot } from '../src/scheduling/domain/entities/slot.js';
import { SlotRepository } from '../src/scheduling/domain/repositories/slot.repository.js';
import { MAX_UPCOMING_BOOKINGS_PER_CUSTOMER } from '../src/scheduling/domain/services/booking-quota.js';
import { Customer } from '../src/scheduling/domain/value-objects/customer.js';
import { TimeRange } from '../src/scheduling/domain/value-objects/time-range.js';
import { InMemoryBookingQueries } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-booking.queries.js';
import { InMemorySlotRepository } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { PrismaConnection } from '../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';

const NOW = new Date('2026-12-16T08:00:00.000Z');
const AWA = { customerName: 'Awa Diallo', customerEmail: 'awa@example.com' };

function slotAt(startsAt: string): Slot {
  const start = new Date(startsAt);

  return Slot.open(TimeRange.create(start, new Date(start.getTime() + 45 * 60_000)));
}

/**
 * Suite séparée du parcours nominal, et pour une raison concrète : le quota
 * d'écriture de l'API est de dix requêtes par minute, compté par instance
 * d'application. Enchaîner quatre réservations dans la suite principale
 * l'épuiserait, et c'est un 429 qui tomberait au lieu du 409 attendu.
 */
describe('Quota de réservations par client', () => {
  const slots = new InMemorySlotRepository();
  const limite = MAX_UPCOMING_BOOKINGS_PER_CUSTOMER;

  let app: NestExpressApplication;
  let agenda: Slot[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaConnection)
      .useValue({ client: null })
      .overrideProvider(SlotRepository)
      .useValue(slots)
      .overrideProvider(BookingQueries)
      .useValue(new InMemoryBookingQueries(slots))
      .overrideProvider(Clock)
      .useValue(new FixedClock(NOW))
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    agenda = Array.from({ length: limite + 1 }, (_, index) =>
      slotAt(`2026-12-${String(17 + index).padStart(2, '0')}T09:00:00.000Z`),
    );
    slots.reset(agenda);
  });

  function reserver(slot: Slot, client = AWA) {
    return request(app.getHttpServer())
      .post('/bookings')
      .send({ ...client, slotId: slot.id.value });
  }

  it(`refuse le rendez-vous suivant les ${limite} premiers, sans retenir le créneau`, async () => {
    for (const libre of agenda.slice(0, limite)) {
      await reserver(libre).expect(201);
    }

    const refuse = agenda[limite]!;
    const response = await reserver(refuse).expect(409);

    expect(response.body.code).toBe('BOOKING_QUOTA_REACHED');
    expect(response.body.message).toContain(String(limite));

    // Le créneau refusé reste disponible : c'est le client qui est au plafond,
    // pas l'agenda qui est bloqué.
    await reserver(refuse, {
      customerName: 'Kofi Mensah',
      customerEmail: 'kofi@example.com',
    }).expect(201);
  });

  it('publie la limite appliquée, pour que les interfaces ne la recopient pas', async () => {
    const response = await request(app.getHttpServer()).get('/bookings/policy').expect(200);

    // Le test ne vérifie pas que la limite vaut deux, mais qu'elle vaut la même
    // chose que la règle appliquée : une interface qui lit cette route et un
    // client qui se heurte au refus parlent forcément du même nombre.
    expect(response.body).toEqual({ maxUpcomingBookingsPerCustomer: limite });
  });

  it('ne compte pas les rendez-vous déjà passés', async () => {
    const passes = [
      slotAt('2026-12-10T09:00:00.000Z'),
      slotAt('2026-12-11T09:00:00.000Z'),
      slotAt('2026-12-12T09:00:00.000Z'),
    ];
    for (const passe of passes) {
      passe.book(
        Customer.create(AWA.customerName, AWA.customerEmail),
        new Date('2026-12-01T08:00:00.000Z'),
      );
    }
    slots.reset([...passes, ...agenda]);

    await reserver(agenda[0]!).expect(201);
  });
});
