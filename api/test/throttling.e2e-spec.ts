import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { Clock } from '../src/shared/application/clock.js';
import { FixedClock } from '../src/shared/infrastructure/fixed-clock.js';
import { BookingQueries } from '../src/scheduling/application/ports/booking-queries.js';
import { SlotRepository } from '../src/scheduling/domain/repositories/slot.repository.js';
import { InMemoryBookingQueries } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-booking.queries.js';
import { InMemorySlotRepository } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { PrismaConnection } from '../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';
import { BOOKING_WRITE_THROTTLE } from '../src/config/throttling.js';

const PAYLOAD = {
  slotId: '00000000-0000-4000-8000-000000000000',
  customerName: 'Awa Diallo',
  customerEmail: 'awa@example.com',
};

describe('Limitation du débit', () => {
  const limit = BOOKING_WRITE_THROTTLE.default.limit;

  let app: NestExpressApplication;

  beforeAll(async () => {
    const slots = new InMemorySlotRepository();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaConnection)
      .useValue({ client: null })
      .overrideProvider(SlotRepository)
      .useValue(slots)
      .overrideProvider(BookingQueries)
      .useValue(new InMemoryBookingQueries(slots))
      .overrideProvider(Clock)
      .useValue(new FixedClock(new Date('2026-12-16T08:00:00.000Z')))
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('coupe les créations de réservation au-delà du quota', async () => {
    const statuses: number[] = [];
    let lastBody: unknown;

    for (let attempt = 0; attempt < limit + 1; attempt += 1) {
      const response = await request(app.getHttpServer()).post('/bookings').send(PAYLOAD);
      statuses.push(response.status);
      lastBody = response.body;
    }

    expect(statuses.slice(0, limit)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
    expect(lastBody).toEqual({
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
      message: 'Trop de demandes en peu de temps. Patientez une minute puis réessayez.',
    });
  });

  // Un relais de confiance est déclaré par la configuration de la suite : le
  // quota doit suivre l'adresse relayée, sans quoi il devient global.
  it('compte le quota par client et non par passerelle', async () => {
    const saturate = async (): Promise<number> => {
      let status = 0;
      for (let attempt = 0; attempt < limit + 1; attempt += 1) {
        const response = await request(app.getHttpServer())
          .post('/bookings')
          .set('X-Forwarded-For', '203.0.113.7')
          .send(PAYLOAD);
        status = response.status;
      }
      return status;
    };

    expect(await saturate()).toBe(429);

    const neighbour = await request(app.getHttpServer())
      .post('/bookings')
      .set('X-Forwarded-For', '203.0.113.8')
      .send(PAYLOAD);

    expect(neighbour.status).not.toBe(429);
  });
});
