import { Booking } from '../../domain/entities/booking';
import type { Slot } from '../../domain/entities/slot';
import {
  BookingRepository,
  type BookingRequest,
} from '../../domain/repositories/booking.repository';
import type { BookingPolicy } from '../../domain/services/booking-quota';
import type { EmailAddress } from '../../domain/value-objects/email-address';
import { ApiError } from '../http/errors';

export class InMemoryBookingRepository extends BookingRepository {
  private readonly bookings: Booking[] = [];

  constructor(
    private readonly slots: Slot[] = [],
    private readonly policy: BookingPolicy = { maxUpcomingBookings: 2 },
  ) {
    super();
  }

  place(request: BookingRequest): Promise<Booking> {
    const slot = this.slots.find((candidate) => candidate.id === request.slotId);

    if (slot === undefined) {
      return Promise.reject(
        new ApiError('SLOT_NOT_FOUND', 'Aucun créneau ne correspond.', 404),
      );
    }
    if (this.bookings.some((booking) => booking.slotId === slot.id)) {
      return Promise.reject(
        new ApiError(
          'SLOT_ALREADY_BOOKED',
          "Ce créneau vient d'être réservé. Merci d'en choisir un autre.",
          409,
        ),
      );
    }

    const booking = new Booking(
      `booking-${this.bookings.length + 1}`,
      slot.id,
      slot.period,
      request.customerName.value,
      request.customerEmail.value,
      new Date('2026-12-16T08:00:00.000Z'),
    );
    this.bookings.push(booking);

    return Promise.resolve(booking);
  }

  listForCustomer(email: EmailAddress): Promise<Booking[]> {
    return Promise.resolve(
      this.bookings.filter((booking) => booking.customerEmail === email.value),
    );
  }

  readPolicy(): Promise<BookingPolicy> {
    return Promise.resolve(this.policy);
  }
}
