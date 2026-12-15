import { beforeEach, describe, expect, it } from 'vitest';
import { Slot } from '../../domain/entities/slot.js';
import { InvalidEmailAddressError } from '../../domain/errors.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { TimeRange } from '../../domain/value-objects/time-range.js';
import { InMemoryBookingQueries } from '../../infrastructure/persistence/in-memory/in-memory-booking.queries.js';
import { InMemorySlotRepository } from '../../infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { ListCustomerBookings } from './list-customer-bookings.use-case.js';

function slotAt(startsAt: string): Slot {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + 45 * 60_000);

  return Slot.open(TimeRange.create(start, end));
}

describe('ListCustomerBookings', () => {
  const placedAt = new Date('2026-12-16T08:00:00.000Z');

  let listCustomerBookings: ListCustomerBookings;

  beforeEach(() => {
    const morning = slotAt('2026-12-16T09:00:00.000Z');
    const afternoon = slotAt('2026-12-16T14:00:00.000Z');
    const free = slotAt('2026-12-17T09:00:00.000Z');

    morning.book(Customer.create('Awa Diallo', 'awa@example.com'), placedAt);
    afternoon.book(Customer.create('Kofi Mensah', 'kofi@example.com'), placedAt);

    const slots = new InMemorySlotRepository([morning, afternoon, free]);
    listCustomerBookings = new ListCustomerBookings(new InMemoryBookingQueries(slots));
  });

  it('ne renvoie que les réservations du client', async () => {
    const found = await listCustomerBookings.execute('awa@example.com');

    expect(found).toHaveLength(1);
    expect(found[0]?.customerEmail).toBe('awa@example.com');
  });

  it('retrouve le client quelle que soit la casse saisie', async () => {
    const found = await listCustomerBookings.execute('  AWA@Example.com ');

    expect(found).toHaveLength(1);
  });

  it('renvoie une liste vide pour un client sans réservation', async () => {
    expect(await listCustomerBookings.execute('inconnu@example.com')).toEqual([]);
  });

  it('refuse une adresse invalide', async () => {
    await expect(listCustomerBookings.execute('pas-un-email')).rejects.toThrow(
      InvalidEmailAddressError,
    );
  });
});
