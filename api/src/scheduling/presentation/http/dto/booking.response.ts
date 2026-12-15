import { ApiProperty } from '@nestjs/swagger';
import type { BookingView } from '../../../application/views/booking.view.js';

/** Le créneau tel qu'il est rappelé dans une réservation. */
export class BookedSlotResponse {
  @ApiProperty({ format: 'uuid', example: '4f0d2d5a-8c3b-4e6f-9a21-7c5b1e3d8f40' })
  id!: string;

  @ApiProperty({ format: 'date-time', example: '2026-01-12T08:00:00.000Z' })
  startsAt!: string;

  @ApiProperty({ format: 'date-time', example: '2026-01-12T08:45:00.000Z' })
  endsAt!: string;
}

/**
 * Décrit la réponse de `POST /bookings` et de `GET /bookings`. Même raison
 * qu'ailleurs : la vue reste en application, sa description reste ici.
 */
export class BookingResponse implements BookingView {
  @ApiProperty({ format: 'uuid', example: 'b1c9f0de-6a52-4d83-91f7-2e0a4c6b5d17' })
  id!: string;

  @ApiProperty({
    example: 'Awa Diallo',
    description: 'Nom normalisé : espaces superflus retirés.',
  })
  customerName!: string;

  @ApiProperty({
    format: 'email',
    example: 'awa@example.com',
    description: 'Adresse normalisée en minuscules, ce qui rend la recherche insensible à la casse.',
  })
  customerEmail!: string;

  @ApiProperty({ format: 'date-time', example: '2026-01-05T14:32:08.117Z' })
  placedAt!: string;

  @ApiProperty({ type: BookedSlotResponse })
  slot!: BookedSlotResponse;
}
