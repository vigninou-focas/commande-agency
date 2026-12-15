import { CustomerName } from '../value-objects/customer-name';
import { EmailAddress } from '../value-objects/email-address';
import { Slot } from './slot';

export interface BookingCustomer {
  readonly name: CustomerName;
  readonly email: EmailAddress;
}

export class Booking {
  private constructor(
    readonly id: string,
    readonly slot: Slot,
    readonly customer: BookingCustomer,
    private readonly placed: Date,
  ) {}

  static restore(props: {
    id: string;
    slot: Slot;
    customer: BookingCustomer;
    placedAt: Date;
  }): Booking {
    return new Booking(props.id, props.slot, props.customer, new Date(props.placedAt));
  }

  get placedAt(): Date {
    return new Date(this.placed);
  }
}
