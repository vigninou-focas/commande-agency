import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsISO8601, IsOptional } from 'class-validator';

export class ListSlotsQueryDto {
  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-01-12T00:00:00.000Z',
    description: 'Borne basse, incluse. Par défaut, l’instant présent.',
  })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-01-19T00:00:00.000Z',
    description: 'Borne haute, exclue. Par défaut, la fin de l’agenda publié.',
  })
  @IsOptional()
  @IsISO8601()
  to?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'À vrai, masque les créneaux déjà réservés.',
  })
  @IsOptional()
  // Seuls les deux littéraux attendus sont convertis : convertir le reste
  // priverait @IsBoolean de toute valeur à rejeter.
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  onlyAvailable?: boolean;
}
