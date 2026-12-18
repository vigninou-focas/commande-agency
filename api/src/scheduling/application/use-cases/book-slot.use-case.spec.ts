import { beforeEach, describe, expect, it } from 'vitest';
import { FixedClock } from '../../../shared/infrastructure/fixed-clock.js';
import { Slot } from '../../domain/entities/slot.js';
import {
  BookingQuotaReachedError,
  InvalidCustomerNameError,
  InvalidEmailAddressError,
  SlotAlreadyBookedError,
  SlotNotFoundError,
} from '../../domain/errors.js';
import { MAX_UPCOMING_BOOKINGS_PER_CUSTOMER } from '../../domain/services/booking-quota.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { TimeRange } from '../../domain/value-objects/time-range.js';
import { InMemoryBookingQueries } from '../../infrastructure/persistence/in-memory/in-memory-booking.queries.js';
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
    bookSlot = new BookSlot(slots, new InMemoryBookingQueries(slots), new FixedClock(now));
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

  describe('quota du client', () => {
    const AWA = 'awa@example.com';

    /** Crée un créneau d'une heure démarrant à l'heure voulue. */
    function slotAt(startsAt: string): Slot {
      const start = new Date(startsAt);

      return Slot.open(
        TimeRange.create(start, new Date(start.getTime() + 45 * 60_000)),
      );
    }

    function reserve(target: Slot, email = AWA): Promise<unknown> {
      return bookSlot.execute({
        slotId: target.id.value,
        customerName: 'Awa Diallo',
        customerEmail: email,
      });
    }

    it(`refuse au-delà de ${MAX_UPCOMING_BOOKINGS_PER_CUSTOMER} rendez-vous à venir`, async () => {
      const agenda = [
        slotAt('2026-12-17T09:00:00.000Z'),
        slotAt('2026-12-18T09:00:00.000Z'),
        slotAt('2026-12-19T09:00:00.000Z'),
        slotAt('2026-12-20T09:00:00.000Z'),
      ];
      slots.reset(agenda);

      for (const libre of agenda.slice(0, MAX_UPCOMING_BOOKINGS_PER_CUSTOMER)) {
        await reserve(libre);
      }

      await expect(reserve(agenda[MAX_UPCOMING_BOOKINGS_PER_CUSTOMER]!)).rejects.toThrow(
        BookingQuotaReachedError,
      );
    });

    it('ne compte pas les rendez-vous déjà passés', async () => {
      const passes = [
        slotAt('2026-12-14T09:00:00.000Z'),
        slotAt('2026-12-14T10:00:00.000Z'),
        slotAt('2026-12-15T09:00:00.000Z'),
      ];
      const aVenir = slotAt('2026-12-20T09:00:00.000Z');
      slots.reset([...passes, aVenir]);

      // Réservés avant que l'horloge n'atteigne `now`, donc derrière nous.
      for (const passe of passes) {
        passe.book(Customer.create('Awa Diallo', AWA), new Date('2026-12-10T08:00:00.000Z'));
      }

      await expect(reserve(aVenir)).resolves.toBeDefined();
    });

    it('compte par client, sans gêner les autres', async () => {
      const agenda = [
        slotAt('2026-12-17T09:00:00.000Z'),
        slotAt('2026-12-18T09:00:00.000Z'),
        slotAt('2026-12-19T09:00:00.000Z'),
        slotAt('2026-12-20T09:00:00.000Z'),
      ];
      slots.reset(agenda);

      for (const libre of agenda.slice(0, MAX_UPCOMING_BOOKINGS_PER_CUSTOMER)) {
        await reserve(libre);
      }

      await expect(
        reserve(agenda[MAX_UPCOMING_BOOKINGS_PER_CUSTOMER]!, 'kofi@example.com'),
      ).resolves.toBeDefined();
    });
  });
});
