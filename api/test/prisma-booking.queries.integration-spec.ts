import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CustomerBookingRecord } from '../src/scheduling/application/ports/booking-queries.js';
import { Slot } from '../src/scheduling/domain/entities/slot.js';
import { Customer } from '../src/scheduling/domain/value-objects/customer.js';
import { EmailAddress } from '../src/scheduling/domain/value-objects/email-address.js';
import { PrismaBookingQueries } from '../src/scheduling/infrastructure/persistence/prisma/prisma-booking.queries.js';
import { PrismaSlotRepository } from '../src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.js';
import { openTestConnection, slotAt, truncateAll } from './support/integration-database.js';

const PLACED_AT = new Date('2026-12-16T08:00:00.000Z');

describe('PrismaBookingQueries sur PostgreSQL', () => {
  const connection = openTestConnection();
  const slots = new PrismaSlotRepository(connection);
  const bookings = new PrismaBookingQueries(connection);

  let afternoon: Slot;
  let morning: Slot;

  async function book(slot: Slot, name: string, email: string): Promise<void> {
    slot.book(Customer.create(name, email), PLACED_AT);
    await slots.save(slot);
  }

  function listFor(email: string): Promise<CustomerBookingRecord[]> {
    return bookings.listForCustomer(EmailAddress.create(email));
  }

  beforeAll(async () => {
    await connection.client.$connect();
  });

  afterAll(async () => {
    await connection.client.$disconnect();
  });

  beforeEach(async () => {
    await truncateAll(connection);

    afternoon = slotAt('2026-12-16T14:00:00.000Z');
    morning = slotAt('2026-12-16T09:00:00.000Z');

    // L'après-midi est réservé en premier : l'ordre attendu vient du créneau,
    // pas de l'ordre d'insertion.
    await book(afternoon, 'Awa Diallo', 'awa@example.com');
    await book(morning, 'Awa Diallo', 'awa@example.com');
    await book(slotAt('2026-12-17T09:00:00.000Z'), 'Kofi Mensah', 'kofi@example.com');
    await slots.save(slotAt('2026-12-17T14:00:00.000Z'));
  });

  it('ne renvoie que les réservations du client', async () => {
    const found = await listFor('awa@example.com');

    expect(found).toHaveLength(2);
    expect(found.every((record) => record.customerEmail === 'awa@example.com')).toBe(true);
  });

  it('trie les réservations par heure de créneau', async () => {
    const found = await listFor('awa@example.com');

    expect(found.map((record) => record.slotId)).toEqual([
      morning.id.value,
      afternoon.id.value,
    ]);
  });

  it('retrouve le client quelle que soit la casse saisie', async () => {
    const found = await listFor('  AWA@Example.com ');

    expect(found).toHaveLength(2);
  });

  it('expose le créneau joint à la réservation', async () => {
    const [first] = await listFor('awa@example.com');

    expect(first).toEqual({
      bookingId: morning.booking?.id.value,
      slotId: morning.id.value,
      startsAt: new Date('2026-12-16T09:00:00.000Z'),
      endsAt: new Date('2026-12-16T09:45:00.000Z'),
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
      placedAt: PLACED_AT,
    });
  });

  it('renvoie une liste vide pour un client sans réservation', async () => {
    const found = await listFor('inconnu@example.com');

    expect(found).toEqual([]);
  });
});
