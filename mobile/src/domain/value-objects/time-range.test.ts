import { InvalidTimeRangeError } from '../errors';
import { TimeRange } from './time-range';

const startsAt = new Date('2026-12-16T08:00:00.000Z');
const endsAt = new Date('2026-12-16T08:45:00.000Z');

describe('TimeRange', () => {
  it('calcule sa durée en minutes', () => {
    expect(TimeRange.create(startsAt, endsAt).durationInMinutes).toBe(45);
  });

  it('protège ses bornes contre les mutations externes', () => {
    const period = TimeRange.create(startsAt, endsAt);

    period.startsAt.setFullYear(2000);

    expect(period.startsAt.toISOString()).toBe(startsAt.toISOString());
  });

  it('refuse une fin antérieure ou égale au début', () => {
    expect(() => TimeRange.create(endsAt, startsAt)).toThrow(InvalidTimeRangeError);
    expect(() => TimeRange.create(startsAt, startsAt)).toThrow(InvalidTimeRangeError);
  });

  it('refuse une date invalide', () => {
    expect(() => TimeRange.create(new Date('pas-une-date'), endsAt)).toThrow(InvalidTimeRangeError);
  });

  it('situe son début par rapport à un instant de référence', () => {
    const period = TimeRange.create(startsAt, endsAt);

    expect(period.startsBefore(new Date('2026-12-16T09:00:00.000Z'))).toBe(true);
    expect(period.startsBefore(new Date('2026-12-16T07:00:00.000Z'))).toBe(false);
  });
});
