import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/shared/application/clock.js';
import { FixedClock } from '../src/shared/infrastructure/fixed-clock.js';
import { ApiExceptionFilter } from '../src/shared/presentation/api-exception.filter.js';
import { BookingQueries } from '../src/scheduling/application/ports/booking-queries.js';
import { SlotRepository } from '../src/scheduling/domain/repositories/slot.repository.js';
import { InMemoryBookingQueries } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-booking.queries.js';
import { InMemorySlotRepository } from '../src/scheduling/infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { PrismaConnection } from '../src/scheduling/infrastructure/persistence/prisma/prisma-connection.js';
import { BOOKING_WRITE_THROTTLE } from '../src/config/throttling.js';

describe('Limitation du débit', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env['DATABASE_URL'] ??= 'postgresql://salon:salon@localhost:5432/salon';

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

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('coupe les créations de réservation au-delà du quota', async () => {
    const limit = BOOKING_WRITE_THROTTLE.default.limit;
    const payload = {
      slotId: '00000000-0000-4000-8000-000000000000',
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    };

    const statuses: number[] = [];
    for (let attempt = 0; attempt < limit + 1; attempt += 1) {
      const response = await request(app.getHttpServer()).post('/bookings').send(payload);
      statuses.push(response.status);
    }

    expect(statuses.slice(0, limit)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
  });
});
