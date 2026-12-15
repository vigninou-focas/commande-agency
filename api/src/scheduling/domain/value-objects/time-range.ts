import { InvalidTimeRangeError } from '../errors.js';

const MILLISECONDS_PER_MINUTE = 60_000;

/** Plage horaire fermée à gauche, ouverte à droite : [startsAt, endsAt[. */
export class TimeRange {
  private constructor(
    private readonly start: Date,
    private readonly end: Date,
  ) {}

  static create(startsAt: Date, endsAt: Date): TimeRange {
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new InvalidTimeRangeError('Les bornes du créneau ne sont pas des dates valides.');
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new InvalidTimeRangeError('La fin du créneau doit être postérieure à son début.');
    }
    return new TimeRange(new Date(startsAt), new Date(endsAt));
  }

  get startsAt(): Date {
    return new Date(this.start);
  }

  get endsAt(): Date {
    return new Date(this.end);
  }

  get durationInMinutes(): number {
    return (this.end.getTime() - this.start.getTime()) / MILLISECONDS_PER_MINUTE;
  }

  startsBefore(reference: Date): boolean {
    return this.start.getTime() < reference.getTime();
  }
}
