import { describe, expect, it } from 'vitest';
import { InvalidTimeRangeError } from '../errors';
import { TimeRange } from './time-range';

describe('TimeRange', () => {
  const start = new Date('2026-12-16T09:00:00.000Z');
  const end = new Date('2026-12-16T09:45:00.000Z');

  it('calcule sa durée', () => {
    expect(TimeRange.create(start, end).durationInMinutes).toBe(45);
  });

  it('rejette une plage inversée ou vide', () => {
    expect(() => TimeRange.create(end, start)).toThrow(InvalidTimeRangeError);
    expect(() => TimeRange.create(start, start)).toThrow(InvalidTimeRangeError);
  });

  it('produit une clé de journée stable', () => {
    const period = TimeRange.create(start, end);
    const sameDay = TimeRange.create(
      new Date(start.getTime() + 3_600_000),
      new Date(end.getTime() + 3_600_000),
    );

    expect(period.day).toBe(sameDay.day);
  });
});
