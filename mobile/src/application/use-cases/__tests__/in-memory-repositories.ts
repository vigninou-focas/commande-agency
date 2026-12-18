import { Booking } from '../../../domain/entities/booking';
import { Slot } from '../../../domain/entities/slot';
import {
  BookingRepository,
  type PlaceBookingRequest,
} from '../../../domain/repositories/booking.repository';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../../domain/repositories/slot.repository';
import { BookingPolicy } from '../../../domain/services/booking-quota';
import { EmailAddress } from '../../../domain/value-objects/email-address';
import { Clock } from '../../clock';

export class FixedClock implements Clock {
  constructor(private readonly instant: Date) {}

  now(): Date {
    return new Date(this.instant);
  }
}

export class InMemorySlotRepository extends SlotRepository {
  readonly criteria: SlotSearchCriteria[] = [];

  constructor(private readonly slots: Slot[] = []) {
    super();
  }

  async search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    this.criteria.push(criteria);

    return this.slots.filter((slot) => {
      const startsAt = slot.period.startsAt.getTime();
      if (criteria.from !== undefined && startsAt < criteria.from.getTime()) {
        return false;
      }
      if (criteria.to !== undefined && startsAt > criteria.to.getTime()) {
        return false;
      }
      return criteria.onlyAvailable !== true || slot.isAvailable;
    });
  }
}

export class FailingSlotRepository extends SlotRepository {
  constructor(private readonly failure: Error) {
    super();
  }

  async search(): Promise<Slot[]> {
    throw this.failure;
  }
}

export class InMemoryBookingRepository extends BookingRepository {
  readonly placed: PlaceBookingRequest[] = [];
  private readonly bookings: Booking[] = [];
  private nextFailure: Error | null = null;

  constructor(
    private readonly slots: Slot[] = [],
    private readonly clock: Clock = new FixedClock(new Date('2026-12-15T09:00:00.000Z')),
    private readonly policy: BookingPolicy = { maxUpcomingBookings: 2 },
  ) {
    super();
  }

  failNextPlacement(failure: Error): void {
    this.nextFailure = failure;
  }

  async place(request: PlaceBookingRequest): Promise<Booking> {
    if (this.nextFailure !== null) {
      const failure = this.nextFailure;
      this.nextFailure = null;
      throw failure;
    }

    const slot = this.slots.find((candidate) => candidate.id === request.slotId);
    if (slot === undefined) {
      throw new Error(`Créneau inconnu : ${request.slotId}`);
    }

    this.placed.push(request);
    const booking = Booking.restore({
      id: `booking-${this.bookings.length + 1}`,
      slot,
      customer: { name: request.customerName, email: request.customerEmail },
      placedAt: this.clock.now(),
    });
    this.bookings.push(booking);

    return booking;
  }

  async findByCustomerEmail(email: EmailAddress): Promise<Booking[]> {
    return this.bookings.filter((booking) => booking.customer.email.equals(email));
  }

  async readPolicy(): Promise<BookingPolicy> {
    return this.policy;
  }
}
