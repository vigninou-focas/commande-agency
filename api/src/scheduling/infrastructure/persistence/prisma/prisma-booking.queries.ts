import {
  BookingQueries,
  type CustomerBookingRecord,
} from '../../../application/ports/booking-queries.js';
import { EmailAddress } from '../../../domain/value-objects/email-address.js';
import { PrismaConnection } from './prisma-connection.js';

export class PrismaBookingQueries extends BookingQueries {
  constructor(private readonly connection: PrismaConnection) {
    super();
  }

  countUpcomingForCustomer(email: EmailAddress, now: Date): Promise<number> {
    return this.connection.client.booking.count({
      where: { customerEmail: email.value, slot: { startsAt: { gt: now } } },
    });
  }

  async listForCustomer(email: EmailAddress): Promise<CustomerBookingRecord[]> {
    const records = await this.connection.client.booking.findMany({
      where: { customerEmail: email.value },
      include: { slot: true },
      orderBy: { slot: { startsAt: 'asc' } },
    });

    return records.map((record) => ({
      bookingId: record.id,
      slotId: record.slotId,
      startsAt: record.slot.startsAt,
      endsAt: record.slot.endsAt,
      customerName: record.customerName,
      customerEmail: record.customerEmail,
      placedAt: record.placedAt,
    }));
  }
}
