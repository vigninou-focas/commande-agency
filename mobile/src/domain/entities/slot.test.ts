import { TimeRange } from '../value-objects/time-range';
import { Slot } from './slot';

const period = TimeRange.create(
  new Date('2026-12-16T08:00:00.000Z'),
  new Date('2026-12-16T08:45:00.000Z'),
);

function slotWith(available: boolean): Slot {
  return Slot.restore({ id: 'slot-1', period, available });
}

describe('Slot', () => {
  it('est réservable tant qu\'il est libre et à venir', () => {
    expect(slotWith(true).isBookable(new Date('2026-12-16T07:00:00.000Z'))).toBe(true);
  });

  it('cesse d\'être réservable une fois commencé', () => {
    expect(slotWith(true).isBookable(new Date('2026-12-16T08:30:00.000Z'))).toBe(false);
  });

  it('n\'est pas réservable lorsqu\'il est déjà pris', () => {
    expect(slotWith(false).isBookable(new Date('2026-12-16T07:00:00.000Z'))).toBe(false);
  });
});
