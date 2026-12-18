import { Booking } from '../entities/booking';

/**
 * La limite n'est pas écrite ici : elle est appliquée par l'API, qui la publie.
 * L'application la reçoit et s'en sert pour avertir avant l'envoi — une règle
 * recopiée dans trois dépôts finit toujours par diverger dans deux d'entre eux.
 */
export interface BookingPolicy {
  maxUpcomingBookings: number;
}

export interface QuotaStatus {
  /** Rendez-vous que le client détient encore, le passé exclu. */
  upcoming: number;
  maximum: number;
  isReached: boolean;
}

export function assessQuota(
  bookings: Booking[],
  policy: BookingPolicy,
  reference: Date,
): QuotaStatus {
  const upcoming = bookings.filter(
    (booking) => !booking.slot.period.startsBefore(reference),
  ).length;

  return {
    upcoming,
    maximum: policy.maxUpcomingBookings,
    isReached: upcoming >= policy.maxUpcomingBookings,
  };
}
