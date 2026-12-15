import { IsNotEmpty, IsString } from 'class-validator';

export class ListBookingsQueryDto {
  @IsString()
  @IsNotEmpty()
  email!: string;
}
