import { ApiProperty } from '@nestjs/swagger';
import type { BookingPolicyView } from '../../../application/views/booking-policy.view.js';

/**
 * Décrit la réponse de `GET /bookings/policy` dans le contrat OpenAPI. Comme
 * pour les autres réponses, le `implements` fait échouer la compilation si la
 * vue applicative change sans que la documentation suive.
 */
export class BookingPolicyResponse implements BookingPolicyView {
  @ApiProperty({
    example: 2,
    minimum: 1,
    description:
      'Nombre de rendez-vous à venir qu’un même client peut détenir. La tentative suivante est refusée avec le code `BOOKING_QUOTA_REACHED`.',
  })
  maxUpcomingBookingsPerCustomer!: number;
}
