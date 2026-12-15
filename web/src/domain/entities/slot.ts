import type { TimeRange } from '../value-objects/time-range';

export class Slot {
  constructor(
    readonly id: string,
    readonly period: TimeRange,
    readonly available: boolean,
  ) {}

  /** Un créneau libre dont l'heure de début n'est pas encore passée. */
  isBookableAt(reference: Date): boolean {
    return this.available && !this.period.startsBefore(reference);
  }
}
