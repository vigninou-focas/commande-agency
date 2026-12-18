import { Booking } from '../../domain/entities/booking';
import {
  BookingRepository,
  type PlaceBookingRequest,
} from '../../domain/repositories/booking.repository';
import { BookingPolicy } from '../../domain/services/booking-quota';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { toBooking } from './booking.mapper';
import { BookingDto, BookingPolicyDto } from './dto';
import { HttpClient } from './http-client';

export class ApiBookingRepository extends BookingRepository {
  constructor(private readonly http: HttpClient) {
    super();
  }

  async place(request: PlaceBookingRequest): Promise<Booking> {
    const dto = await this.http.post<BookingDto>('/bookings', {
      slotId: request.slotId,
      customerName: request.customerName.value,
      customerEmail: request.customerEmail.value,
    });

    return toBooking(dto);
  }

  async findByCustomerEmail(email: EmailAddress): Promise<Booking[]> {
    const dtos = await this.http.get<BookingDto[]>('/bookings', { email: email.value });

    return dtos.map(toBooking);
  }

  async readPolicy(): Promise<BookingPolicy> {
    const dto = await this.http.get<BookingPolicyDto>('/bookings/policy');

    return { maxUpcomingBookings: dto.maxUpcomingBookingsPerCustomer };
  }
}
