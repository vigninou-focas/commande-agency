import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ListBookingsQueryDto {
  @ApiProperty({
    format: 'email',
    example: 'awa@example.com',
    description: 'La recherche est insensible à la casse et aux espaces de bordure.',
  })
  @IsString()
  @IsNotEmpty()
  email!: string;
}
