import { beforeEach, describe, expect, it } from 'vitest';
import { FixedClock } from '../../../shared/infrastructure/fixed-clock.js';
import { Slot } from '../../domain/entities/slot.js';
import {
  InvalidCustomerNameError,
  InvalidEmailAddressError,
  SlotAlreadyBookedError,
  SlotNotFoundError,
} from '../../domain/errors.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { TimeRange } from '../../domain/value-objects/time-range.js';
import { InMemorySlotRepository } from '../../infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { BookSlot } from './book-slot.use-case.js';

describe('BookSlot', () => {
  const now = new Date('2026-12-16T08:00:00.000Z');

  let slots: InMemorySlotRepository;
  let bookSlot: BookSlot;
  let slot: Slot;

  beforeEach(() => {
    slot = Slot.open(
      TimeRange.create(
        new Date('2026-12-16T09:00:00.000Z'),
        new Date('2026-12-16T09:45:00.000Z'),
      ),
    );
    slots = new InMemorySlotRepository([slot]);
    bookSlot = new BookSlot(slots, new FixedClock(now));
  });

  it('réserve un créneau libre et renvoie la réservation', async () => {
    const booking = await bookSlot.execute({
      slotId: slot.id.value,
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });

    expect(booking.customerName).toBe('Awa Diallo');
    expect(booking.customerEmail).toBe('awa@example.com');
    expect(booking.placedAt).toBe(now.toISOString());
    expect(booking.slot.id).toBe(slot.id.value);
  });

  it('rend le créneau indisponible', async () => {
    await bookSlot.execute({
      slotId: slot.id.value,
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });

    const stored = await slots.findById(slot.id);
    expect(stored?.isAvailable).toBe(false);
  });

  it('refuse un créneau déjà réservé', async () => {
    slot.book(Customer.create('Kofi Mensah', 'kofi@example.com'), now);

    await expect(
      bookSlot.execute({
        slotId: slot.id.value,
        customerName: 'Awa Diallo',
        customerEmail: 'awa@example.com',
      }),
    ).rejects.toThrow(SlotAlreadyBookedError);
  });

  it('signale un créneau inexistant', async () => {
    await expect(
      bookSlot.execute({
        slotId: '00000000-0000-4000-8000-000000000000',
        customerName: 'Awa Diallo',
        customerEmail: 'awa@example.com',
      }),
    ).rejects.toThrow(SlotNotFoundError);
  });

  it('valide le client avant de toucher au créneau', async () => {
    await expect(
      bookSlot.execute({
        slotId: slot.id.value,
        customerName: 'Awa Diallo',
        customerEmail: 'pas-un-email',
      }),
    ).rejects.toThrow(InvalidEmailAddressError);

    await expect(
      bookSlot.execute({
        slotId: slot.id.value,
        customerName: 'A',
        customerEmail: 'awa@example.com',
      }),
    ).rejects.toThrow(InvalidCustomerNameError);

    const stored = await slots.findById(slot.id);
    expect(stored?.isAvailable).toBe(true);
  });
});
