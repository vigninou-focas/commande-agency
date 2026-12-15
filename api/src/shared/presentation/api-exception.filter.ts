import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { statusForDomainError } from '../../scheduling/presentation/http/domain-error.mapper.js';
import { DomainError } from '../domain/domain-error.js';

/**
 * Le texte porté par ThrottlerException est en anglais et nomme sa classe :
 * aucun client ne traduit ce code, l'utilisateur lirait donc ce message tel quel.
 */
const TOO_MANY_REQUESTS_MESSAGE =
  'Trop de demandes en peu de temps. Patientez une minute puis réessayez.';

export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string | string[];
}

/**
 * Unique sortie d'erreur de l'API : toute réponse en échec a la même forme.
 * Les erreurs non prévues sont journalisées côté serveur et renvoyées sans
 * détail, pour ne rien divulguer de l'implémentation.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.describe(exception);

    response.status(body.statusCode).json(body);
  }

  private describe(exception: unknown): ApiErrorBody {
    if (exception instanceof DomainError) {
      const statusCode = statusForDomainError(exception.code);
      return { statusCode, code: exception.code, message: exception.message };
    }

    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    this.logger.error(
      'Erreur inattendue',
      exception instanceof Error ? exception.stack : String(exception),
    );

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: "Une erreur inattendue est survenue. L'incident a été journalisé.",
    };
  }

  private fromHttpException(exception: HttpException): ApiErrorBody {
    const statusCode = exception.getStatus();

    if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
      return {
        statusCode,
        code: codeForStatus(statusCode),
        message: TOO_MANY_REQUESTS_MESSAGE,
      };
    }

    const payload = exception.getResponse();
    const message =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? (payload as { message: string | string[] }).message
        : exception.message;

    return { statusCode, code: codeForStatus(statusCode), message };
  }
}

function codeForStatus(statusCode: number): string {
  switch (statusCode) {
    case HttpStatus.BAD_REQUEST:
      return 'VALIDATION_FAILED';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return 'PAYLOAD_TOO_LARGE';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'TOO_MANY_REQUESTS';
    default:
      return 'REQUEST_FAILED';
  }
}
