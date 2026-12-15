import { beforeEach, describe, expect, it } from 'vitest';
import {
  InvalidCustomerNameError,
  InvalidEmailAddressError,
} from '../../domain/errors';
import { InMemoryBookingRepository } from '../../infrastructure/in-memory/in-memory-booking.repository';
import { ApiError } from '../../infrastructure/http/errors';
import { buildSlot } from '../../test/fixtures';
import { BookSlot } from './book-slot.use-case';

describe('BookSlot', () => {
  const slot = buildSlot('slot-1', '2026-12-16T09:00:00.000Z');

  let bookSlot: BookSlot;

  beforeEach(() => {
    bookSlot = new BookSlot(new InMemoryBookingRepository([slot]));
  });

  it('normalise la saisie avant de réserver', async () => {
    const booking = await bookSlot.execute({
      slotId: slot.id,
      customerName: '  Awa   Diallo ',
      customerEmail: ' AWA@Example.com ',
    });

    expect(booking.customerName).toBe('Awa Diallo');
    expect(booking.customerEmail).toBe('awa@example.com');
  });

  it('refuse une saisie invalide sans appeler le dépôt', async () => {
    await expect(
      bookSlot.execute({
        slotId: slot.id,
        customerName: 'Awa Diallo',
        customerEmail: 'pas-un-email',
      }),
    ).rejects.toThrow(InvalidEmailAddressError);

    await expect(
      bookSlot.execute({
        slotId: slot.id,
        customerName: 'A',
        customerEmail: 'awa@example.com',
      }),
    ).rejects.toThrow(InvalidCustomerNameError);
  });

  it('remonte le conflit quand le créneau vient d\'être pris', async () => {
    const payload = {
      slotId: slot.id,
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    };
    await bookSlot.execute(payload);

    await expect(
      bookSlot.execute({ ...payload, customerEmail: 'kofi@example.com' }),
    ).rejects.toMatchObject({ code: 'SLOT_ALREADY_BOOKED' });
    await expect(bookSlot.execute(payload)).rejects.toBeInstanceOf(ApiError);
  });
});
