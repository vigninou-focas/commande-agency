import { beforeEach, describe, expect, it } from 'vitest';
import { SlotAlreadyBookedError, SlotNoLongerBookableError } from '../errors.js';
import { Customer } from '../value-objects/customer.js';
import { TimeRange } from '../value-objects/time-range.js';
import { Slot } from './slot.js';

describe('Slot', () => {
  const startsAt = new Date('2026-12-16T09:00:00.000Z');
  const endsAt = new Date('2026-12-16T09:45:00.000Z');
  const beforeOpening = new Date('2026-12-16T08:00:00.000Z');

  let slot: Slot;
  let customer: Customer;

  beforeEach(() => {
    slot = Slot.open(TimeRange.create(startsAt, endsAt));
    customer = Customer.create('Awa Diallo', 'awa@example.com');
  });

  it('naît disponible', () => {
    expect(slot.isAvailable).toBe(true);
    expect(slot.booking).toBeNull();
  });

  it('retient la réservation qui vient d\'être posée', () => {
    const booking = slot.book(customer, beforeOpening);

    expect(slot.isAvailable).toBe(false);
    expect(slot.booking).toBe(booking);
    expect(booking.slotId.equals(slot.id)).toBe(true);
    expect(booking.customer.email.value).toBe('awa@example.com');
  });

  it('refuse une seconde réservation', () => {
    slot.book(customer, beforeOpening);
    const other = Customer.create('Kofi Mensah', 'kofi@example.com');

    expect(() => slot.book(other, beforeOpening)).toThrow(SlotAlreadyBookedError);
  });

  it('refuse une réservation après le début du créneau', () => {
    const afterOpening = new Date('2026-12-16T09:15:00.000Z');

    expect(() => slot.book(customer, afterOpening)).toThrow(SlotNoLongerBookableError);
  });

  it('accepte une réservation posée à l\'instant exact du début', () => {
    expect(() => slot.book(customer, startsAt)).not.toThrow();
  });
});
