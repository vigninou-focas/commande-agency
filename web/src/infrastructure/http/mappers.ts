import { Booking } from '../../domain/entities/booking';
import { Slot } from '../../domain/entities/slot';
import { TimeRange } from '../../domain/value-objects/time-range';
import type { BookingDto, SlotDto } from './dto';

export function toSlot(dto: SlotDto): Slot {
  return new Slot(
    dto.id,
    TimeRange.create(new Date(dto.startsAt), new Date(dto.endsAt)),
    dto.available,
  );
}

export function toBooking(dto: BookingDto): Booking {
  return new Booking(
    dto.id,
    dto.slot.id,
    TimeRange.create(new Date(dto.slot.startsAt), new Date(dto.slot.endsAt)),
    dto.customerName,
    dto.customerEmail,
    new Date(dto.placedAt),
  );
}
