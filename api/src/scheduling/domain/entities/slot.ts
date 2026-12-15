import { SlotAlreadyBookedError, SlotNoLongerBookableError } from '../errors.js';
import { Customer } from '../value-objects/customer.js';
import { SlotId } from '../value-objects/slot-id.js';
import { TimeRange } from '../value-objects/time-range.js';
import { Booking } from './booking.js';

/**
 * Racine d'agrégat. Le créneau porte sa propre disponibilité : la réservation
 * est son unique enfant, ce qui évite d'avoir à synchroniser deux agrégats.
 */
export class Slot {
  private constructor(
    readonly id: SlotId,
    readonly period: TimeRange,
    private reservation: Booking | null,
  ) {}

  static open(period: TimeRange): Slot {
    return new Slot(SlotId.generate(), period, null);
  }

  static restore(props: { id: SlotId; period: TimeRange; booking: Booking | null }): Slot {
    return new Slot(props.id, props.period, props.booking);
  }

  get booking(): Booking | null {
    return this.reservation;
  }

  get isAvailable(): boolean {
    return this.reservation === null;
  }

  book(customer: Customer, at: Date): Booking {
    if (this.reservation !== null) {
      throw new SlotAlreadyBookedError();
    }
    if (this.period.startsBefore(at)) {
      throw new SlotNoLongerBookableError();
    }

    this.reservation = Booking.place(this.id, customer, at);
    return this.reservation;
  }
}
