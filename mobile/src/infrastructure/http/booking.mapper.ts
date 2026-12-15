import { Booking } from '../../domain/entities/booking';
import { Slot } from '../../domain/entities/slot';
import { CustomerName } from '../../domain/value-objects/customer-name';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { TimeRange } from '../../domain/value-objects/time-range';
import { BookingDto } from './dto';

export function toBooking(dto: BookingDto): Booking {
  return Booking.restore({
    id: dto.id,
    slot: Slot.restore({
      id: dto.slot.id,
      period: TimeRange.create(new Date(dto.slot.startsAt), new Date(dto.slot.endsAt)),
      available: false,
    }),
    customer: {
      name: CustomerName.create(dto.customerName),
      email: EmailAddress.create(dto.customerEmail),
    },
    placedAt: new Date(dto.placedAt),
  });
}
