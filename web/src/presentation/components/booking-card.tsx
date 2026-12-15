import type { Booking } from '../../domain/entities/booking';
import { formatDateTime, formatDay, formatPeriod } from '../formatting';

interface BookingCardProps {
  booking: Booking;
  upcoming: boolean;
}

export function BookingCard({ booking, upcoming }: BookingCardProps) {
  return (
    <article className={upcoming ? 'booking booking-upcoming' : 'booking booking-past'}>
      <h3>{formatDay(booking.period.startsAt)}</h3>
      <p className="booking-period">{formatPeriod(booking.period)}</p>
      <p className="booking-customer">{booking.customerName}</p>
      <p className="booking-meta">
        {upcoming ? 'À venir' : 'Passée'} · réservée le {formatDateTime(booking.placedAt)}
      </p>
    </article>
  );
}
