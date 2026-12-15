import { IsNotEmpty, IsString } from 'class-validator';

/**
 * Ne valide que la forme de la requête. Le format d'une adresse e-mail ou la
 * longueur d'un nom sont des règles du domaine : elles restent dans les objets-valeurs.
 */
export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  slotId!: string;

  @IsString()
  @IsNotEmpty()
  customerName!: string;

  @IsString()
  @IsNotEmpty()
  customerEmail!: string;
}
