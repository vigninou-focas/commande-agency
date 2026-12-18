import {
  BookingQueries,
  type CustomerBookingRecord,
} from '../../../application/ports/booking-queries.js';
import { SlotRepository } from '../../../domain/repositories/slot.repository.js';
import { EmailAddress } from '../../../domain/value-objects/email-address.js';

export class InMemoryBookingQueries extends BookingQueries {
  constructor(private readonly slots: SlotRepository) {
    super();
  }

  async countUpcomingForCustomer(email: EmailAddress, now: Date): Promise<number> {
    const records = await this.listForCustomer(email);

    return records.filter((record) => record.startsAt.getTime() > now.getTime()).length;
  }

  async listForCustomer(email: EmailAddress): Promise<CustomerBookingRecord[]> {
    const slots = await this.slots.search({});

    return slots.flatMap((slot) => {
      const booking = slot.booking;
      if (booking === null || !booking.customer.email.equals(email)) {
        return [];
      }

      return [
        {
          bookingId: booking.id.value,
          slotId: slot.id.value,
          startsAt: slot.period.startsAt,
          endsAt: slot.period.endsAt,
          customerName: booking.customer.name.value,
          customerEmail: booking.customer.email.value,
          placedAt: booking.placedAt,
        },
      ];
    });
  }
}
