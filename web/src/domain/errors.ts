export abstract class DomainError extends Error {
  protected constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidEmailAddressError extends DomainError {
  constructor() {
    super('INVALID_EMAIL', 'Cette adresse e-mail ne semble pas valide.');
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
  constructor() {
    super('INVALID_TIME_RANGE', "La plage horaire reçue n'est pas cohérente.");
  }
}
