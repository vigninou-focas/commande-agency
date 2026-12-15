import { Booking } from '../../domain/entities/booking.js';
import { Slot } from '../../domain/entities/slot.js';
import type { CustomerBookingRecord } from '../ports/booking-queries.js';

export interface BookingView {
  id: string;
  customerName: string;
  customerEmail: string;
  placedAt: string;
  slot: {
    id: string;
    startsAt: string;
    endsAt: string;
  };
}

export function toBookingView(slot: Slot, booking: Booking): BookingView {
  return {
    id: booking.id.value,
    customerName: booking.customer.name.value,
    customerEmail: booking.customer.email.value,
    placedAt: booking.placedAt.toISOString(),
    slot: {
      id: slot.id.value,
      startsAt: slot.period.startsAt.toISOString(),
      endsAt: slot.period.endsAt.toISOString(),
    },
  };
}

export function bookingRecordToView(record: CustomerBookingRecord): BookingView {
  return {
    id: record.bookingId,
    customerName: record.customerName,
    customerEmail: record.customerEmail,
    placedAt: record.placedAt.toISOString(),
    slot: {
      id: record.slotId,
      startsAt: record.startsAt.toISOString(),
      endsAt: record.endsAt.toISOString(),
    },
  };
}
