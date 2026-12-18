import type { Booking } from '../../domain/entities/booking';
import {
  BookingRepository,
  type BookingRequest,
} from '../../domain/repositories/booking.repository';
import type { BookingPolicy } from '../../domain/services/booking-quota';
import type { EmailAddress } from '../../domain/value-objects/email-address';
import type { BookingDto, BookingPolicyDto } from './dto';
import type { HttpClient } from './http-client';
import { toBooking } from './mappers';

export class ApiBookingRepository extends BookingRepository {
  constructor(private readonly http: HttpClient) {
    super();
  }

  async place(request: BookingRequest): Promise<Booking> {
    const booking = await this.http.post<BookingDto>('/bookings', {
      slotId: request.slotId,
      customerName: request.customerName.value,
      customerEmail: request.customerEmail.value,
    });

    return toBooking(booking);
  }

  async listForCustomer(email: EmailAddress): Promise<Booking[]> {
    const bookings = await this.http.get<BookingDto[]>('/bookings', {
      email: email.value,
    });

    return bookings.map(toBooking);
  }

  async readPolicy(): Promise<BookingPolicy> {
    const policy = await this.http.get<BookingPolicyDto>('/bookings/policy');

    return { maxUpcomingBookings: policy.maxUpcomingBookingsPerCustomer };
  }
}
