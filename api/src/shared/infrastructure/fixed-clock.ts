import { Clock } from '../application/clock.js';

/** Horloge figée : rend les scénarios de test reproductibles. */
export class FixedClock extends Clock {
  constructor(private instant: Date) {
    super();
  }

  now(): Date {
    return new Date(this.instant);
  }

  moveTo(instant: Date): void {
    this.instant = new Date(instant);
  }
}
