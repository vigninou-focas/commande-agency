import { Clock } from '../../../shared/application/clock.js';
import { BookingQuotaReachedError, SlotNotFoundError } from '../../domain/errors.js';
import { SlotRepository } from '../../domain/repositories/slot.repository.js';
import {
  hasReachedBookingQuota,
  MAX_UPCOMING_BOOKINGS_PER_CUSTOMER,
} from '../../domain/services/booking-quota.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { SlotId } from '../../domain/value-objects/slot-id.js';
import { BookingQueries } from '../ports/booking-queries.js';
import { toBookingView, type BookingView } from '../views/booking.view.js';

export interface BookSlotCommand {
  slotId: string;
  customerName: string;
  customerEmail: string;
}

export class BookSlot {
  constructor(
    private readonly slots: SlotRepository,
    private readonly bookings: BookingQueries,
    private readonly clock: Clock,
  ) {}

  async execute(command: BookSlotCommand): Promise<BookingView> {
    const slotId = SlotId.create(command.slotId);
    const customer = Customer.create(command.customerName, command.customerEmail);
    const now = this.clock.now();

    const slot = await this.slots.findById(slotId);
    if (slot === null) {
      throw new SlotNotFoundError(slotId.value);
    }

    // Le quota est vérifié ici pour que le client reçoive un message clair dans
    // le cas courant. Il l'est une seconde fois au moment d'écrire, car deux
    // demandes simultanées liraient toutes deux un compte encore sous la
    // limite : seule la base peut trancher cette course.
    const upcoming = await this.bookings.countUpcomingForCustomer(customer.email, now);
    if (hasReachedBookingQuota(upcoming)) {
      throw new BookingQuotaReachedError(MAX_UPCOMING_BOOKINGS_PER_CUSTOMER);
    }

    const booking = slot.book(customer, now);
    await this.slots.save(slot);

    return toBookingView(slot, booking);
  }
}
