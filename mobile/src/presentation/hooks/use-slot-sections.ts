import { useMemo } from 'react';
import { Slot } from '../../domain/entities/slot';
import { dayKey, formatDay } from '../formatting';

export interface SlotSection {
  key: string;
  title: string;
  data: Slot[];
}

export function groupSlotsByDay(slots: Slot[]): SlotSection[] {
  const sections: SlotSection[] = [];
  const indexByKey = new Map<string, number>();

  for (const slot of slots) {
    const startsAt = slot.period.startsAt;
    const key = dayKey(startsAt);
    const existing = indexByKey.get(key);

    if (existing === undefined) {
      indexByKey.set(key, sections.length);
      sections.push({ key, title: formatDay(startsAt), data: [slot] });
    } else {
      sections[existing]?.data.push(slot);
    }
  }

  return sections;
}

export function useSlotSections(slots: Slot[]): SlotSection[] {
  return useMemo(() => groupSlotsByDay(slots), [slots]);
}
