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
import { TimeRange } from '../src/scheduling/domain/value-objects/time-range.js';
import { InMemoryBookingQueries } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-booking.queries.js';
import { InMemorySlotRepository } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { PrismaConnection } from '../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';

const NOW = new Date('2026-12-16T08:00:00.000Z');

function slotAt(startsAt: string): Slot {
  const start = new Date(startsAt);

  return Slot.open(TimeRange.create(start, new Date(start.getTime() + 45 * 60_000)));
}

describe('Parcours de réservation', () => {
  const slots = new InMemorySlotRepository();

  let app: NestExpressApplication;
  let morning: Slot;
  let afternoon: Slot;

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
    morning = slotAt('2026-12-16T09:00:00.000Z');
    afternoon = slotAt('2026-12-16T14:00:00.000Z');
    slots.reset([morning, afternoon, slotAt('2026-12-15T09:00:00.000Z')]);
  });

  describe('GET /slots', () => {
    it('liste les créneaux à venir avec leur disponibilité', async () => {
      const response = await request(app.getHttpServer()).get('/slots').expect(200);

      expect(response.body).toEqual([
        {
          id: morning.id.value,
          startsAt: '2026-12-16T09:00:00.000Z',
          endsAt: '2026-12-16T09:45:00.000Z',
          durationInMinutes: 45,
          available: true,
        },
        {
          id: afternoon.id.value,
          startsAt: '2026-12-16T14:00:00.000Z',
          endsAt: '2026-12-16T14:45:00.000Z',
          durationInMinutes: 45,
          available: true,
        },
      ]);
    });

    it('ne renvoie que les créneaux libres quand on le demande', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: morning.id.value,
          customerName: 'Awa Diallo',
          customerEmail: 'awa@example.com',
        })
        .expect(201);

      const filtered = await request(app.getHttpServer())
        .get('/slots')
        .query({ onlyAvailable: 'true' })
        .expect(200);
      const complete = await request(app.getHttpServer())
        .get('/slots')
        .query({ onlyAvailable: 'false' })
        .expect(200);

      expect(filtered.body.map((slot: { id: string }) => slot.id)).toEqual([
        afternoon.id.value,
      ]);
      expect(complete.body).toHaveLength(2);
    });

    it.each(['oui', '1'])(
      'rejette une disponibilité exprimée par « %s »',
      async (onlyAvailable) => {
        const response = await request(app.getHttpServer())
          .get('/slots')
          .query({ onlyAvailable })
          .expect(400);

        expect(response.body.code).toBe('VALIDATION_FAILED');
      },
    );

    it('rejette une borne temporelle mal formée', async () => {
      const response = await request(app.getHttpServer())
        .get('/slots')
        .query({ from: 'hier' })
        .expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
    });
  });

  describe('POST /bookings', () => {
    it('réserve un créneau libre', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: morning.id.value,
          customerName: 'Awa Diallo',
          customerEmail: 'AWA@Example.com',
        })
        .expect(201);

      expect(response.body).toMatchObject({
        customerName: 'Awa Diallo',
        customerEmail: 'awa@example.com',
        placedAt: NOW.toISOString(),
        slot: { id: morning.id.value },
      });
      expect(response.headers['cache-control']).toBe('no-store');
    });

    it('refuse un créneau déjà pris', async () => {
      const payload = {
        slotId: morning.id.value,
        customerName: 'Awa Diallo',
        customerEmail: 'awa@example.com',
      };
      await request(app.getHttpServer()).post('/bookings').send(payload).expect(201);

      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({ ...payload, customerEmail: 'kofi@example.com' })
        .expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        code: 'SLOT_ALREADY_BOOKED',
        message: "Ce créneau vient d'être réservé. Merci d'en choisir un autre.",
      });
    });

    it('signale un créneau inexistant', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: '00000000-0000-4000-8000-000000000000',
          customerName: 'Awa Diallo',
          customerEmail: 'awa@example.com',
        })
        .expect(404);

      expect(response.body.code).toBe('SLOT_NOT_FOUND');
    });

    it('refuse une adresse e-mail invalide', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: morning.id.value,
          customerName: 'Awa Diallo',
          customerEmail: 'pas-un-email',
        })
        .expect(422);

      expect(response.body.code).toBe('INVALID_EMAIL');
    });

    it('rejette les champs non attendus', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: morning.id.value,
          customerName: 'Awa Diallo',
          customerEmail: 'awa@example.com',
          role: 'admin',
        })
        .expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
    });
  });

  describe('GET /bookings', () => {
    it('liste les réservations du client', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .send({
          slotId: afternoon.id.value,
          customerName: 'Awa Diallo',
          customerEmail: 'awa@example.com',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/bookings')
        .query({ email: 'awa@example.com' })
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].slot.id).toBe(afternoon.id.value);
    });

    it('interdit la mise en cache des données personnelles', async () => {
      const response = await request(app.getHttpServer())
        .get('/bookings')
        .query({ email: 'awa@example.com' })
        .expect(200);

      expect(response.headers['cache-control']).toBe('no-store');
    });

    it('exige une adresse e-mail', async () => {
      await request(app.getHttpServer()).get('/bookings').expect(400);
    });
  });
});
