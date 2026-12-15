/** Contrat minimal partagé par les erreurs porteuses d'un code exploitable par l'interface. */
export interface CodedError {
  readonly code: string;
  readonly message: string;
}

export abstract class DomainError extends Error implements CodedError {
  protected constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidEmailAddressError extends DomainError {
  constructor(received: string) {
    super('INVALID_EMAIL', `L'adresse e-mail « ${received} » est invalide.`);
  }
}

export class InvalidCustomerNameError extends DomainError {
  constructor(minLength: number, maxLength: number) {
    super(
      'INVALID_CUSTOMER_NAME',
      `Le nom doit contenir entre ${minLength} et ${maxLength} caractères.`,
    );
  }
}

export class InvalidTimeRangeError extends DomainError {
  constructor(reason: string) {
    super('INVALID_TIME_RANGE', reason);
  }
}

export class SlotNoLongerBookableError extends DomainError {
  constructor() {
    super('SLOT_NO_LONGER_BOOKABLE', "Ce créneau n'est plus réservable.");
  }
}

export function isCodedError(error: unknown): error is CodedError {
  return (
    error instanceof Error &&
    typeof (error as Partial<CodedError>).code === 'string'
  );
}
