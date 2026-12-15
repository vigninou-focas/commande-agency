import { describe, expect, it } from 'vitest';
import { buildSlot } from '../test/fixtures';
import { groupByDay } from './slot-grouping';

describe('groupByDay', () => {
  it('rassemble les créneaux d\'une même journée', () => {
    const grouped = groupByDay([
      buildSlot('a', '2026-12-16T09:00:00.000Z'),
      buildSlot('b', '2026-12-16T14:00:00.000Z'),
      buildSlot('c', '2026-12-17T09:00:00.000Z'),
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.slots.map((slot) => slot.id)).toEqual(['a', 'b']);
    expect(grouped[1]?.slots.map((slot) => slot.id)).toEqual(['c']);
  });

  it('conserve l\'ordre d\'arrivée des journées', () => {
    const grouped = groupByDay([
      buildSlot('a', '2026-12-16T09:00:00.000Z'),
      buildSlot('b', '2026-12-17T09:00:00.000Z'),
      buildSlot('c', '2026-12-16T15:00:00.000Z'),
    ]);

    expect(grouped.map((day) => day.slots.length)).toEqual([2, 1]);
  });

  it('ne produit aucune journée pour une liste vide', () => {
    expect(groupByDay([])).toEqual([]);
  });
});
