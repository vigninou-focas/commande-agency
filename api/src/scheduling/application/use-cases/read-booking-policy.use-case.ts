import { MAX_UPCOMING_BOOKINGS_PER_CUSTOMER } from '../../domain/services/booking-quota.js';
import type { BookingPolicyView } from '../views/booking-policy.view.js';

/**
 * Publie la limite que l'API applique, afin que les interfaces n'aient pas à la
 * recopier.
 *
 * Un client qui connaît la règle peut prévenir l'utilisateur avant l'envoi, au
 * lieu de le laisser se heurter à un refus. Mais une règle écrite à trois
 * endroits finit toujours par diverger à deux d'entre eux : elle n'a donc qu'un
 * seul domicile, le domaine de l'API, et les interfaces la demandent.
 */
export class ReadBookingPolicy {
  execute(): BookingPolicyView {
    return { maxUpcomingBookingsPerCustomer: MAX_UPCOMING_BOOKINGS_PER_CUSTOMER };
  }
}
