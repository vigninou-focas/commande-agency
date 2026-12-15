import { describe, expect, it } from 'vitest';
import { InMemorySlotRepository } from '../../infrastructure/in-memory/in-memory-slot.repository';
import { buildSlot } from '../../test/fixtures';
import { ListAvailableSlots } from './list-available-slots.use-case';

describe('ListAvailableSlots', () => {
  const now = new Date('2026-12-16T08:00:00.000Z');

  const yesterday = buildSlot('passe', '2026-12-15T09:00:00.000Z');
  const afternoon = buildSlot('apres-midi', '2026-12-16T14:00:00.000Z');
  const morning = buildSlot('matin', '2026-12-16T09:00:00.000Z', false);
  const farAway = buildSlot('lointain', '2027-02-01T09:00:00.000Z');

  const build = () =>
    new ListAvailableSlots(
      new InMemorySlotRepository([afternoon, yesterday, farAway, morning]),
      () => now,
    );

  it('écarte le passé et trie chronologiquement', async () => {
    const found = await build().execute();

    expect(found.map((slot) => slot.id)).toEqual(['matin', 'apres-midi']);
  });

  it('limite la recherche à l\'horizon demandé', async () => {
    const found = await build().execute({ withinDays: 60 });

    expect(found.map((slot) => slot.id)).toEqual(['matin', 'apres-midi', 'lointain']);
  });

  it('peut ne remonter que les créneaux libres', async () => {
    const found = await build().execute({ onlyAvailable: true });

    expect(found.map((slot) => slot.id)).toEqual(['apres-midi']);
  });
});
