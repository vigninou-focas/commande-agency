import { describe, expect, it } from 'vitest';
import { buildSlot } from '../../test/fixtures';

describe('Slot', () => {
  const now = new Date('2026-12-16T08:00:00.000Z');

  it('est réservable quand il est libre et à venir', () => {
    expect(buildSlot('a', '2026-12-16T09:00:00.000Z').isBookableAt(now)).toBe(true);
  });

  it('n\'est pas réservable s\'il est déjà pris', () => {
    expect(buildSlot('a', '2026-12-16T09:00:00.000Z', false).isBookableAt(now)).toBe(
      false,
    );
  });

  it('n\'est pas réservable une fois commencé', () => {
    expect(buildSlot('a', '2026-12-16T07:00:00.000Z').isBookableAt(now)).toBe(false);
  });
});
