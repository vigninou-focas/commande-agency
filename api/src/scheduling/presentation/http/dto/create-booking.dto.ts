import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * Ne valide que la forme de la requête. Le format d'une adresse e-mail ou la
 * longueur d'un nom sont des règles du domaine : elles restent dans les objets-valeurs.
 */
export class CreateBookingDto {
  @ApiProperty({
    format: 'uuid',
    example: '4f0d2d5a-8c3b-4e6f-9a21-7c5b1e3d8f40',
    description: 'Identifiant d’un créneau obtenu via `GET /slots`.',
  })
  @IsString()
  @IsNotEmpty()
  slotId!: string;

  @ApiProperty({
    example: 'Awa Diallo',
    description: 'Entre 2 et 80 caractères une fois les espaces superflus retirés.',
  })
  @IsString()
  @IsNotEmpty()
  customerName!: string;

  @ApiProperty({
    format: 'email',
    example: 'awa@example.com',
    description: 'Normalisée en minuscules avant stockage.',
  })
  @IsString()
  @IsNotEmpty()
  customerEmail!: string;
}
