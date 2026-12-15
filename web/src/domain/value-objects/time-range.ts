import { InvalidTimeRangeError } from '../errors';

const MILLISECONDS_PER_MINUTE = 60_000;

export class TimeRange {
  private constructor(
    private readonly start: Date,
    private readonly end: Date,
  ) {}

  static create(startsAt: Date, endsAt: Date): TimeRange {
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new InvalidTimeRangeError();
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new InvalidTimeRangeError();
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

  /** Clé de regroupement par journée, dans le fuseau du navigateur. */
  get day(): string {
    return [
      this.start.getFullYear(),
      String(this.start.getMonth() + 1).padStart(2, '0'),
      String(this.start.getDate()).padStart(2, '0'),
    ].join('-');
  }
}
