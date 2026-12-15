import {
  ArgumentsHost,
  Catch,
  HttpStatus,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../../../shared/domain/domain-error.js';

/**
 * Traduit les erreurs métier en réponses HTTP. Les règles du domaine ignorent
 * tout du protocole : la correspondance vit ici, et nulle part ailleurs.
 */
@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter<DomainError> {
  private static readonly STATUS_BY_CODE: Readonly<Record<string, HttpStatus>> = {
    SLOT_NOT_FOUND: HttpStatus.NOT_FOUND,
    SLOT_ALREADY_BOOKED: HttpStatus.CONFLICT,
  };

  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      DomainErrorFilter.STATUS_BY_CODE[error.code] ?? HttpStatus.UNPROCESSABLE_ENTITY;

    response.status(status).json({
      statusCode: status,
      code: error.code,
      message: error.message,
    });
  }
}
