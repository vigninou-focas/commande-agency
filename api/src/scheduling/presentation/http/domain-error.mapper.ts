import { HttpStatus } from '@nestjs/common';

const STATUS_BY_CODE: Readonly<Record<string, HttpStatus>> = {
  SLOT_NOT_FOUND: HttpStatus.NOT_FOUND,
  SLOT_ALREADY_BOOKED: HttpStatus.CONFLICT,
  // Comme le créneau déjà pris : la demande est bien formée, c'est l'état
  // courant du compte qui s'y oppose.
  BOOKING_QUOTA_REACHED: HttpStatus.CONFLICT,
};

/**
 * Les règles du domaine ignorent tout de HTTP : la correspondance entre un code
 * métier et un statut vit ici, et nulle part ailleurs.
 */
export function statusForDomainError(code: string): HttpStatus {
  return STATUS_BY_CODE[code] ?? HttpStatus.UNPROCESSABLE_ENTITY;
}
