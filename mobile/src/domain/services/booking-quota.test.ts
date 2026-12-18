import { Booking } from '../entities/booking';
import { Slot } from '../entities/slot';
import { CustomerName } from '../value-objects/customer-name';
import { EmailAddress } from '../value-objects/email-address';
import { TimeRange } from '../value-objects/time-range';
import { assessQuota } from './booking-quota';

const now = new Date(2026, 11, 16, 8, 0);
const policy = { maxUpcomingBookings: 2 };
const customer = {
  name: CustomerName.create('Awa Diallo'),
  email: EmailAddress.create('awa@example.com'),
};

function bookingStartingOn(day: number): Booking {
  return Booking.restore({
    id: `booking-${day}`,
    slot: Slot.restore({
      id: `slot-${day}`,
      period: TimeRange.create(new Date(2026, 11, day, 9, 0), new Date(2026, 11, day, 9, 45)),
      available: false,
    }),
    customer,
    placedAt: new Date(2026, 11, 1, 8, 0),
  });
}

describe('assessQuota', () => {
  it('laisse la porte ouverte en deçà du plafond', () => {
    expect(assessQuota([bookingStartingOn(17)], policy, now)).toEqual({
      upcoming: 1,
      maximum: 2,
      isReached: false,
    });
  });

  it('ferme la porte une fois le plafond atteint', () => {
    expect(
      assessQuota([bookingStartingOn(17), bookingStartingOn(18)], policy, now),
    ).toEqual({ upcoming: 2, maximum: 2, isReached: true });
  });

  it('ne retient pas les rendez-vous déjà honorés', () => {
    const status = assessQuota(
      [bookingStartingOn(10), bookingStartingOn(11), bookingStartingOn(17)],
      policy,
      now,
    );

    expect(status.upcoming).toBe(1);
    expect(status.isReached).toBe(false);
  });

  it("suit la limite que lui donne l'API, sans en tenir une à elle", () => {
    const bookings = [bookingStartingOn(17)];

    expect(assessQuota(bookings, { maxUpcomingBookings: 1 }, now).isReached).toBe(true);
    expect(assessQuota(bookings, { maxUpcomingBookings: 5 }, now).isReached).toBe(false);
  });
});
