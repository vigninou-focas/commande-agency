import { Slot } from '../../../domain/entities/slot';
import { InvalidEmailAddressError } from '../../../domain/errors';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { BookSlot } from '../book-slot.use-case';
import { CheckBookingQuota } from '../check-booking-quota.use-case';
import { FixedClock, InMemoryBookingRepository } from './in-memory-repositories';

const now = new Date(2026, 11, 16, 8, 0);
const AWA = { customerName: 'Awa Diallo', customerEmail: 'awa@example.com' };

function slotStartingOn(day: number): Slot {
  return Slot.restore({
    id: `slot-${day}`,
    period: TimeRange.create(new Date(2026, 11, day, 9, 0), new Date(2026, 11, day, 9, 45)),
    available: true,
  });
}

describe('CheckBookingQuota', () => {
  function build(maxUpcomingBookings: number) {
    const clock = new FixedClock(now);
    const bookings = new InMemoryBookingRepository(
      [slotStartingOn(17), slotStartingOn(18)],
      clock,
      { maxUpcomingBookings },
    );

    return {
      bookSlot: new BookSlot(bookings),
      checkQuota: new CheckBookingQuota(bookings, clock),
    };
  }

  it('annonce une adresse encore libre de réserver', async () => {
    const { checkQuota } = build(2);

    await expect(checkQuota.execute('awa@example.com')).resolves.toEqual({
      upcoming: 0,
      maximum: 2,
      isReached: false,
    });
  });

  it('annonce le plafond atteint', async () => {
    const { bookSlot, checkQuota } = build(2);
    await bookSlot.execute({ slotId: 'slot-17', ...AWA });
    await bookSlot.execute({ slotId: 'slot-18', ...AWA });

    await expect(checkQuota.execute('awa@example.com')).resolves.toEqual({
      upcoming: 2,
      maximum: 2,
      isReached: true,
    });
  });

  it('ne mélange pas les clients', async () => {
    const { bookSlot, checkQuota } = build(2);
    await bookSlot.execute({ slotId: 'slot-17', ...AWA });
    await bookSlot.execute({ slotId: 'slot-18', ...AWA });

    await expect(checkQuota.execute('kofi@example.com')).resolves.toMatchObject({
      upcoming: 0,
      isReached: false,
    });
  });

  it('refuse une adresse invalide plutôt que de deviner', async () => {
    const { checkQuota } = build(2);

    await expect(checkQuota.execute('awa@')).rejects.toBeInstanceOf(
      InvalidEmailAddressError,
    );
  });
});
