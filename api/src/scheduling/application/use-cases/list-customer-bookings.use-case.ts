import { EmailAddress } from '../../domain/value-objects/email-address.js';
import { BookingQueries } from '../ports/booking-queries.js';
import { bookingRecordToView, type BookingView } from '../views/booking.view.js';

export class ListCustomerBookings {
  constructor(private readonly bookings: BookingQueries) {}

  async execute(rawEmail: string): Promise<BookingView[]> {
    const email = EmailAddress.create(rawEmail);
    const records = await this.bookings.listForCustomer(email);

    return records.map(bookingRecordToView);
  }
}
