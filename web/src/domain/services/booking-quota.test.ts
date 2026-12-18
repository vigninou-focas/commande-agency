import { describe, expect, it } from 'vitest';
import { Booking } from '../entities/booking';
import { TimeRange } from '../value-objects/time-range';
import { assessQuota } from './booking-quota';

const NOW = new Date('2026-12-16T08:00:00.000Z');
const POLICY = { maxUpcomingBookings: 2 };

function bookingAt(startsAt: string): Booking {
  const start = new Date(startsAt);

  return new Booking(
    `booking-${startsAt}`,
    `slot-${startsAt}`,
    TimeRange.create(start, new Date(start.getTime() + 45 * 60_000)),
    'Awa Diallo',
    'awa@example.com',
    new Date('2026-12-01T08:00:00.000Z'),
  );
}

describe('assessQuota', () => {
  it('laisse la porte ouverte en deçà du plafond', () => {
    const status = assessQuota([bookingAt('2026-12-17T09:00:00.000Z')], POLICY, NOW);

    expect(status).toEqual({ upcoming: 1, maximum: 2, isReached: false });
  });

  it('ferme la porte une fois le plafond atteint', () => {
    const status = assessQuota(
      [bookingAt('2026-12-17T09:00:00.000Z'), bookingAt('2026-12-18T09:00:00.000Z')],
      POLICY,
      NOW,
    );

    expect(status).toEqual({ upcoming: 2, maximum: 2, isReached: true });
  });

  it('ne retient pas les rendez-vous déjà honorés', () => {
    const status = assessQuota(
      [
        bookingAt('2026-12-10T09:00:00.000Z'),
        bookingAt('2026-12-11T09:00:00.000Z'),
        bookingAt('2026-12-17T09:00:00.000Z'),
      ],
      POLICY,
      NOW,
    );

    expect(status.upcoming).toBe(1);
    expect(status.isReached).toBe(false);
  });

  it('suit la limite que lui donne l’API, sans en tenir une à elle', () => {
    const bookings = [bookingAt('2026-12-17T09:00:00.000Z')];

    expect(assessQuota(bookings, { maxUpcomingBookings: 1 }, NOW).isReached).toBe(true);
    expect(assessQuota(bookings, { maxUpcomingBookings: 5 }, NOW).isReached).toBe(false);
  });
});
