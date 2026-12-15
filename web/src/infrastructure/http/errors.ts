/** Erreur renvoyée par l'API avec un code métier exploitable. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isSlotTaken(): boolean {
    return this.code === 'SLOT_ALREADY_BOOKED';
  }
}

/** L'API n'a pas répondu : coupure réseau, serveur arrêté, délai dépassé. */
export class NetworkError extends Error {
  constructor(message = "Le serveur est injoignable. Vérifiez votre connexion.") {
    super(message);
    this.name = 'NetworkError';
  }
}
