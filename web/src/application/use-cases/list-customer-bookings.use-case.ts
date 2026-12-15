import type { Booking } from '../../domain/entities/booking';
import type { BookingRepository } from '../../domain/repositories/booking.repository';
import { EmailAddress } from '../../domain/value-objects/email-address';

export class ListCustomerBookings {
  constructor(private readonly bookings: BookingRepository) {}

  async execute(rawEmail: string): Promise<Booking[]> {
    const found = await this.bookings.listForCustomer(EmailAddress.create(rawEmail));

    return found.sort(
      (a, b) => a.period.startsAt.getTime() - b.period.startsAt.getTime(),
    );
  }
}
