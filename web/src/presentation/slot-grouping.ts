import type { Slot } from '../domain/entities/slot';
import { formatDay } from './formatting';

export interface SlotsOfDay {
  day: string;
  label: string;
  slots: Slot[];
}

/** Regroupe les créneaux par journée, en conservant l'ordre chronologique. */
export function groupByDay(slots: Slot[]): SlotsOfDay[] {
  const days = new Map<string, SlotsOfDay>();

  for (const slot of slots) {
    const key = slot.period.day;
    const existing = days.get(key);

    if (existing === undefined) {
      days.set(key, {
        day: key,
        label: formatDay(slot.period.startsAt),
        slots: [slot],
      });
      continue;
    }

    existing.slots.push(slot);
  }

  return [...days.values()];
}
