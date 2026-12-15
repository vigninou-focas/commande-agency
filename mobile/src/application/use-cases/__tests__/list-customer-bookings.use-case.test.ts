import { Slot } from '../../../domain/entities/slot';
import { InvalidEmailAddressError } from '../../../domain/errors';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { BookSlot } from '../book-slot.use-case';
import { ListCustomerBookings } from '../list-customer-bookings.use-case';
import { InMemoryBookingRepository } from './in-memory-repositories';

function slotAt(id: string, isoStart: string): Slot {
  const startsAt = new Date(isoStart);
  return Slot.restore({
    id,
    period: TimeRange.create(startsAt, new Date(startsAt.getTime() + 45 * 60_000)),
    available: true,
  });
}

const morning = slotAt('matin', '2026-12-16T08:00:00.000Z');
const afternoon = slotAt('apres-midi', '2026-12-16T14:00:00.000Z');

describe('ListCustomerBookings', () => {
  it('ne renvoie que les réservations du client, triées chronologiquement', async () => {
    const repository = new InMemoryBookingRepository([morning, afternoon]);
    const bookSlot = new BookSlot(repository);
    await bookSlot.execute({
      slotId: 'apres-midi',
      customerName: 'Camille Durand',
      customerEmail: 'camille@example.com',
    });
    await bookSlot.execute({
      slotId: 'matin',
      customerName: 'Camille Durand',
      customerEmail: 'CAMILLE@example.com',
    });
    await bookSlot.execute({
      slotId: 'matin',
      customerName: 'Alex Martin',
      customerEmail: 'alex@example.com',
    });

    const bookings = await new ListCustomerBookings(repository).execute({
      email: ' Camille@Example.com ',
    });

    expect(bookings.map((booking) => booking.slot.id)).toEqual(['matin', 'apres-midi']);
  });

  it('renvoie une liste vide pour un client sans réservation', async () => {
    const repository = new InMemoryBookingRepository([morning]);

    const bookings = await new ListCustomerBookings(repository).execute({
      email: 'inconnu@example.com',
    });

    expect(bookings).toEqual([]);
  });

  it('refuse une adresse e-mail invalide', async () => {
    const repository = new InMemoryBookingRepository([morning]);

    await expect(
      new ListCustomerBookings(repository).execute({ email: 'pas-un-email' }),
    ).rejects.toThrow(InvalidEmailAddressError);
  });
});
