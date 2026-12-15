import { SlotNoLongerBookableError } from '../errors';
import { TimeRange } from '../value-objects/time-range';

export class Slot {
  private constructor(
    readonly id: string,
    readonly period: TimeRange,
    readonly isAvailable: boolean,
  ) {}

  static restore(props: { id: string; period: TimeRange; available: boolean }): Slot {
    return new Slot(props.id, props.period, props.available);
  }

  isBookable(at: Date): boolean {
    return this.isAvailable && !this.period.startsBefore(at);
  }

  ensureBookable(at: Date): void {
    if (!this.isBookable(at)) {
      throw new SlotNoLongerBookableError();
    }
  }
}
