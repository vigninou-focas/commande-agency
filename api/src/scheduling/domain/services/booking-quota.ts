/**
 * Un même client ne peut pas monopoliser l'agenda.
 *
 * Le compte ne porte que sur les rendez-vous **à venir** : un rendez-vous passé
 * ne pèse plus. Compter depuis toujours reviendrait à fermer la porte au client
 * le plus fidèle, ce qu'aucun salon ne souhaite.
 */
export const MAX_UPCOMING_BOOKINGS_PER_CUSTOMER = 3;

export function hasReachedBookingQuota(upcomingBookings: number): boolean {
  return upcomingBookings >= MAX_UPCOMING_BOOKINGS_PER_CUSTOMER;
}
