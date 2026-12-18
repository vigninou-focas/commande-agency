import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../shared/application/clock.js';
import { BookingQueries } from './application/ports/booking-queries.js';
import { BookSlot } from './application/use-cases/book-slot.use-case.js';
import { ListCustomerBookings } from './application/use-cases/list-customer-bookings.use-case.js';
import { ListSlots } from './application/use-cases/list-slots.use-case.js';
import { ReadBookingPolicy } from './application/use-cases/read-booking-policy.use-case.js';
import { SlotRepository } from './domain/repositories/slot.repository.js';
import { PrismaBookingQueries } from './infrastructure/persistence/prisma/prisma-booking.queries.js';
import { PrismaConnection } from './infrastructure/persistence/prisma/prisma-connection.js';
import { PrismaSlotRepository } from './infrastructure/persistence/prisma/prisma-slot.repository.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { BookingsController } from './presentation/http/bookings.controller.js';
import { SlotsController } from './presentation/http/slots.controller.js';

/**
 * Point de montage du contexte « planning ». Les cas d'usage sont construits à
 * la main : le domaine et la couche applicative n'importent rien de NestJS, le
 * framework reste cantonné à l'infrastructure et à la présentation.
 */
@Module({
  controllers: [SlotsController, BookingsController],
  providers: [
    {
      provide: PrismaConnection,
      useFactory: (config: ConfigService) =>
        new PrismaConnection(config.getOrThrow<string>('DATABASE_URL')),
      inject: [ConfigService],
    },
    {
      provide: Clock,
      useFactory: () => new SystemClock(),
    },
    {
      provide: SlotRepository,
      useFactory: (connection: PrismaConnection) => new PrismaSlotRepository(connection),
      inject: [PrismaConnection],
    },
    {
      provide: BookingQueries,
      useFactory: (connection: PrismaConnection) => new PrismaBookingQueries(connection),
      inject: [PrismaConnection],
    },
    {
      provide: ListSlots,
      useFactory: (slots: SlotRepository, clock: Clock) => new ListSlots(slots, clock),
      inject: [SlotRepository, Clock],
    },
    {
      provide: BookSlot,
      useFactory: (slots: SlotRepository, bookings: BookingQueries, clock: Clock) =>
        new BookSlot(slots, bookings, clock),
      inject: [SlotRepository, BookingQueries, Clock],
    },
    {
      provide: ListCustomerBookings,
      useFactory: (bookings: BookingQueries) => new ListCustomerBookings(bookings),
      inject: [BookingQueries],
    },
    {
      provide: ReadBookingPolicy,
      useFactory: () => new ReadBookingPolicy(),
    },
  ],
  exports: [SlotRepository, Clock],
})
export class SchedulingModule {}
