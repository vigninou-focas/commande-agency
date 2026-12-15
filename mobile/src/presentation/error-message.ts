import { isCodedError } from '../domain/errors';

const FALLBACK = 'Une erreur inattendue est survenue. Merci de réessayer.';

export function toDisplayMessage(error: unknown): string {
  if (isCodedError(error) && error.message !== '') {
    return error.message;
  }
  return FALLBACK;
}

export function errorCodeOf(error: unknown): string | null {
  return isCodedError(error) ? error.code : null;
}
