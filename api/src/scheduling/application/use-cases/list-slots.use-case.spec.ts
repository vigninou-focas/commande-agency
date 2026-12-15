import { beforeEach, describe, expect, it } from 'vitest';
import { FixedClock } from '../../../shared/infrastructure/fixed-clock.js';
import { Slot } from '../../domain/entities/slot.js';
import { Customer } from '../../domain/value-objects/customer.js';
import { TimeRange } from '../../domain/value-objects/time-range.js';
import { InMemorySlotRepository } from '../../infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import { ListSlots } from './list-slots.use-case.js';

function slotAt(startsAt: string): Slot {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + 45 * 60_000);

  return Slot.open(TimeRange.create(start, end));
}

describe('ListSlots', () => {
  const now = new Date('2026-12-16T08:00:00.000Z');

  let yesterday: Slot;
  let morning: Slot;
  let afternoon: Slot;
  let slots: InMemorySlotRepository;
  let listSlots: ListSlots;

  beforeEach(() => {
    yesterday = slotAt('2026-12-15T09:00:00.000Z');
    morning = slotAt('2026-12-16T09:00:00.000Z');
    afternoon = slotAt('2026-12-16T14:00:00.000Z');
    slots = new InMemorySlotRepository([afternoon, yesterday, morning]);
    listSlots = new ListSlots(slots, new FixedClock(now));
  });

  it('écarte les créneaux passés et trie par heure de début', async () => {
    const found = await listSlots.execute();

    expect(found.map((slot) => slot.id)).toEqual([morning.id.value, afternoon.id.value]);
  });

  it('expose la disponibilité de chaque créneau', async () => {
    morning.book(Customer.create('Awa Diallo', 'awa@example.com'), now);

    const found = await listSlots.execute();

    expect(found.map((slot) => slot.available)).toEqual([false, true]);
  });

  it('ne renvoie que les créneaux libres si on le demande', async () => {
    morning.book(Customer.create('Awa Diallo', 'awa@example.com'), now);

    const found = await listSlots.execute({ onlyAvailable: true });

    expect(found.map((slot) => slot.id)).toEqual([afternoon.id.value]);
  });

  it('respecte les bornes explicites, y compris dans le passé', async () => {
    const found = await listSlots.execute({
      from: new Date('2026-12-15T00:00:00.000Z'),
      to: new Date('2026-12-16T10:00:00.000Z'),
    });

    expect(found.map((slot) => slot.id)).toEqual([yesterday.id.value, morning.id.value]);
  });
});
