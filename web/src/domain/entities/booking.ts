import type { TimeRange } from '../value-objects/time-range';

export class Booking {
  constructor(
    readonly id: string,
    readonly slotId: string,
    readonly period: TimeRange,
    readonly customerName: string,
    readonly customerEmail: string,
    readonly placedAt: Date,
  ) {}

  isUpcomingAt(reference: Date): boolean {
    return !this.period.startsBefore(reference);
  }
}
