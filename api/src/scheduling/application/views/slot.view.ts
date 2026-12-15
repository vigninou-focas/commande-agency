import { Slot } from '../../domain/entities/slot.js';

export interface SlotView {
  id: string;
  startsAt: string;
  endsAt: string;
  durationInMinutes: number;
  available: boolean;
}

export function toSlotView(slot: Slot): SlotView {
  return {
    id: slot.id.value,
    startsAt: slot.period.startsAt.toISOString(),
    endsAt: slot.period.endsAt.toISOString(),
    durationInMinutes: slot.period.durationInMinutes,
    available: slot.isAvailable,
  };
}
