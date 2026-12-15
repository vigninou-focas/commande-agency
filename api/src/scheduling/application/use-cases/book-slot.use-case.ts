import { Clock } from '../../../shared/application/clock.js';
import { SlotNotFoundError } from '../../domain/errors.js';
import { SlotRepository } from '../../domain/repositories/slot.repository.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { SlotId } from '../../domain/value-objects/slot-id.js';
import { toBookingView, type BookingView } from '../views/booking.view.js';

export interface BookSlotCommand {
  slotId: string;
  customerName: string;
  customerEmail: string;
}

export class BookSlot {
  constructor(
    private readonly slots: SlotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(command: BookSlotCommand): Promise<BookingView> {
    const slotId = SlotId.create(command.slotId);
    const customer = Customer.create(command.customerName, command.customerEmail);

    const slot = await this.slots.findById(slotId);
    if (slot === null) {
      throw new SlotNotFoundError(slotId.value);
    }

    const booking = slot.book(customer, this.clock.now());
    await this.slots.save(slot);

    return toBookingView(slot, booking);
  }
}
