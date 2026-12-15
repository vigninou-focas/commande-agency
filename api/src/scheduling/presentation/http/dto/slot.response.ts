import { ApiProperty } from '@nestjs/swagger';
import type { SlotView } from '../../../application/views/slot.view.js';

/**
 * Décrit la réponse de `GET /slots` dans le contrat OpenAPI.
 *
 * La vue correspondante vit dans la couche application, qui n'a pas à dépendre
 * de NestJS : la documentation reste donc ici. Le `implements` garantit qu'elle
 * ne dérive pas — si la vue gagne un champ, ce fichier cesse de compiler.
 */
export class SlotResponse implements SlotView {
  @ApiProperty({
    format: 'uuid',
    example: '4f0d2d5a-8c3b-4e6f-9a21-7c5b1e3d8f40',
    description: 'Identifiant à fournir à `POST /bookings`.',
  })
  id!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-01-12T08:00:00.000Z',
    description: 'Début du créneau, en UTC. Le client l’affiche dans son fuseau.',
  })
  startsAt!: string;

  @ApiProperty({ format: 'date-time', example: '2026-01-12T08:45:00.000Z' })
  endsAt!: string;

  @ApiProperty({ example: 45, description: 'Durée du créneau, en minutes.' })
  durationInMinutes!: number;

  @ApiProperty({
    example: true,
    description: 'Faux dès qu’une réservation occupe le créneau.',
  })
  available!: boolean;
}
