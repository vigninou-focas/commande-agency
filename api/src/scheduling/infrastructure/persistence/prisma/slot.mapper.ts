import { Booking } from '../../../domain/entities/booking.js';
import { Slot } from '../../../domain/entities/slot.js';
import { BookingId } from '../../../domain/value-objects/booking-id.js';
import { Customer } from '../../../domain/value-objects/customer.js';
import { SlotId } from '../../../domain/value-objects/slot-id.js';
import { TimeRange } from '../../../domain/value-objects/time-range.js';
import type { Prisma } from './generated/client.js';

export type SlotRecord = Prisma.SlotGetPayload<{ include: { booking: true } }>;

export function toDomainSlot(record: SlotRecord): Slot {
  const slotId = SlotId.create(record.id);

  return Slot.restore({
    id: slotId,
    period: TimeRange.create(record.startsAt, record.endsAt),
    booking:
      record.booking === null
        ? null
        : Booking.restore({
            id: BookingId.create(record.booking.id),
            slotId,
            customer: Customer.create(
              record.booking.customerName,
              record.booking.customerEmail,
            ),
            placedAt: record.booking.placedAt,
          }),
  });
}
