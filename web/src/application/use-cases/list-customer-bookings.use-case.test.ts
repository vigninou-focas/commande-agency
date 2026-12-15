import { describe, expect, it } from 'vitest';
import { InvalidEmailAddressError } from '../../domain/errors';
import { InMemoryBookingRepository } from '../../infrastructure/in-memory/in-memory-booking.repository';
import { buildSlot } from '../../test/fixtures';
import { BookSlot } from './book-slot.use-case';
import { ListCustomerBookings } from './list-customer-bookings.use-case';

describe('ListCustomerBookings', () => {
  const slots = [
    buildSlot('slot-1', '2026-12-17T09:00:00.000Z'),
    buildSlot('slot-2', '2026-12-16T09:00:00.000Z'),
  ];

  async function withBookings() {
    const repository = new InMemoryBookingRepository(slots);
    const bookSlot = new BookSlot(repository);

    await bookSlot.execute({
      slotId: 'slot-1',
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });
    await bookSlot.execute({
      slotId: 'slot-2',
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });

    return new ListCustomerBookings(repository);
  }

  it('trie les réservations par date de créneau', async () => {
    const found = await (await withBookings()).execute('awa@example.com');

    expect(found.map((booking) => booking.slotId)).toEqual(['slot-2', 'slot-1']);
  });

  it('retrouve le client quelle que soit la casse', async () => {
    const found = await (await withBookings()).execute(' AWA@Example.com ');

    expect(found).toHaveLength(2);
  });

  it('renvoie une liste vide pour une adresse sans réservation', async () => {
    expect(await (await withBookings()).execute('inconnu@example.com')).toEqual([]);
  });

  it('refuse une adresse invalide', async () => {
    await expect((await withBookings()).execute('awa@')).rejects.toThrow(
      InvalidEmailAddressError,
    );
  });
});
