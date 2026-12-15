import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors.js';
import { TimeRange } from './time-range.js';

describe('TimeRange', () => {
  const start = new Date('2026-12-16T09:00:00.000Z');
  const end = new Date('2026-12-16T09:45:00.000Z');

  it('calcule sa durée en minutes', () => {
    expect(TimeRange.create(start, end).durationInMinutes).toBe(45);
  });

  it('expose des copies de ses bornes', () => {
    const period = TimeRange.create(start, end);
    period.startsAt.setFullYear(2000);

    expect(period.startsAt.toISOString()).toBe(start.toISOString());
  });

  it('rejette une fin antérieure ou égale au début', () => {
    expect(() => TimeRange.create(end, start)).toThrow(InvalidTimeRangeError);
    expect(() => TimeRange.create(start, start)).toThrow(InvalidTimeRangeError);
  });

  it('rejette une date invalide', () => {
    expect(() => TimeRange.create(new Date('pas une date'), end)).toThrow(
      InvalidTimeRangeError,
    );
  });

  it('sait si elle démarre avant un instant donné', () => {
    const period = TimeRange.create(start, end);

    expect(period.startsBefore(new Date('2026-12-16T09:30:00.000Z'))).toBe(true);
    expect(period.startsBefore(new Date('2026-12-16T08:30:00.000Z'))).toBe(false);
  });
});
