import { ApiError, NetworkError } from '../infrastructure/http/errors';

/** Texte affichable pour toute erreur remontée par un cas d'usage. */
export function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError || cause instanceof NetworkError) {
    return cause.message;
  }
  if (cause instanceof Error) {
    return cause.message;
  }

  return "Une erreur inattendue s'est produite.";
}
