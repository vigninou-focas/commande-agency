import { BookingId } from '../value-objects/booking-id.js';
import { Customer } from '../value-objects/customer.js';
import { SlotId } from '../value-objects/slot-id.js';

export class Booking {
  private constructor(
    readonly id: BookingId,
    readonly slotId: SlotId,
    readonly customer: Customer,
    private readonly placed: Date,
  ) {}

  static place(slotId: SlotId, customer: Customer, placedAt: Date): Booking {
    return new Booking(BookingId.generate(), slotId, customer, new Date(placedAt));
  }

  static restore(props: {
    id: BookingId;
    slotId: SlotId;
    customer: Customer;
    placedAt: Date;
  }): Booking {
    return new Booking(props.id, props.slotId, props.customer, new Date(props.placedAt));
  }

  get placedAt(): Date {
    return new Date(this.placed);
  }
}
