import { Slot } from '../domain/entities/slot';
import { TimeRange } from '../domain/value-objects/time-range';

const SLOT_DURATION_IN_MS = 45 * 60_000;

export function buildSlot(id: string, startsAt: string, available = true): Slot {
  const start = new Date(startsAt);

  return new Slot(
    id,
    TimeRange.create(start, new Date(start.getTime() + SLOT_DURATION_IN_MS)),
    available,
  );
}
