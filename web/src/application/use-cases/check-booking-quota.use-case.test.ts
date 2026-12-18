import { describe, expect, it } from 'vitest';
import { InvalidEmailAddressError } from '../../domain/errors';
import { InMemoryBookingRepository } from '../../infrastructure/in-memory/in-memory-booking.repository';
import { buildSlot } from '../../test/fixtures';
import { BookSlot } from './book-slot.use-case';
import { CheckBookingQuota } from './check-booking-quota.use-case';

const NOW = new Date('2026-12-16T08:00:00.000Z');
const AWA = { customerName: 'Awa Diallo', customerEmail: 'awa@example.com' };

describe('CheckBookingQuota', () => {
  function build(maxUpcomingBookings: number) {
    const repository = new InMemoryBookingRepository(
      [
        buildSlot('slot-1', '2026-12-17T09:00:00.000Z'),
        buildSlot('slot-2', '2026-12-18T09:00:00.000Z'),
      ],
      { maxUpcomingBookings },
    );

    return {
      repository,
      bookSlot: new BookSlot(repository),
      checkQuota: new CheckBookingQuota(repository, () => NOW),
    };
  }

  it('annonce une adresse encore libre de réserver', async () => {
    const { checkQuota } = build(2);

    expect(await checkQuota.execute('awa@example.com')).toEqual({
      upcoming: 0,
      maximum: 2,
      isReached: false,
    });
  });

  it('annonce le plafond atteint', async () => {
    const { bookSlot, checkQuota } = build(2);
    await bookSlot.execute({ slotId: 'slot-1', ...AWA });
    await bookSlot.execute({ slotId: 'slot-2', ...AWA });

    expect(await checkQuota.execute('awa@example.com')).toEqual({
      upcoming: 2,
      maximum: 2,
      isReached: true,
    });
  });

  it('ne mélange pas les clients', async () => {
    const { bookSlot, checkQuota } = build(2);
    await bookSlot.execute({ slotId: 'slot-1', ...AWA });
    await bookSlot.execute({ slotId: 'slot-2', ...AWA });

    expect(await checkQuota.execute('kofi@example.com')).toMatchObject({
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
