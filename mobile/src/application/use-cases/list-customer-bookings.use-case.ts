import { Booking } from '../../domain/entities/booking';
import { BookingRepository } from '../../domain/repositories/booking.repository';
import { EmailAddress } from '../../domain/value-objects/email-address';

export interface ListCustomerBookingsQuery {
  email: string;
}

export class ListCustomerBookings {
  constructor(private readonly bookings: BookingRepository) {}

  async execute(query: ListCustomerBookingsQuery): Promise<Booking[]> {
    const email = EmailAddress.create(query.email);
    const found = await this.bookings.findByCustomerEmail(email);

    return [...found].sort(
      (left, right) => left.slot.period.startsAt.getTime() - right.slot.period.startsAt.getTime(),
    );
  }
}
