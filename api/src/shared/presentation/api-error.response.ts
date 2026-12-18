import { ApiProperty } from '@nestjs/swagger';
import type { ApiErrorBody } from './api-exception.filter.js';

/**
 * Toute réponse en échec de l'API a cette forme, quelle que soit la route.
 * `code` est l'identifiant stable sur lequel un client branche son traitement ;
 * `message` est destiné à l'utilisateur et peut changer sans préavis.
 */
export class ApiErrorResponse implements ApiErrorBody {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty({
    example: 'SLOT_ALREADY_BOOKED',
    description:
      'Identifiant stable de l’erreur : SLOT_NOT_FOUND, SLOT_ALREADY_BOOKED, BOOKING_QUOTA_REACHED, SLOT_NO_LONGER_BOOKABLE, INVALID_EMAIL, INVALID_CUSTOMER_NAME, INVALID_IDENTIFIER, VALIDATION_FAILED, TOO_MANY_REQUESTS, INTERNAL_ERROR.',
  })
  code!: string;

  @ApiProperty({
    example: "Ce créneau vient d'être réservé. Merci d'en choisir un autre.",
    description:
      'Message lisible. La validation de la requête en renvoie un par champ fautif, d’où le tableau.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message!: string | string[];
}
