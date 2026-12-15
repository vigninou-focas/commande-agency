/**
 * Erreur métier : elle traduit une règle du domaine, pas un incident technique.
 * Le code est stable et destiné aux clients de l'API, le message à l'utilisateur final.
 */
export abstract class DomainError extends Error {
  protected constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
