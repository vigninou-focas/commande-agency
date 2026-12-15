import { Slot } from '../../domain/entities/slot';
import { TimeRange } from '../../domain/value-objects/time-range';
import { SlotDto } from './dto';

export function toSlot(dto: SlotDto): Slot {
  return Slot.restore({
    id: dto.id,
    period: TimeRange.create(new Date(dto.startsAt), new Date(dto.endsAt)),
    available: dto.available,
  });
}
