import { DomainError } from '../../shared/domain/domain-error.js';

export class InvalidIdentifierError extends DomainError {
  constructor(subject: string, received: string) {
    super(
      'INVALID_IDENTIFIER',
      `L'identifiant de ${subject} « ${received} » n'est pas un UUID valide.`,
    );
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

export class SlotNotFoundError extends DomainError {
  constructor(slotId: string) {
    super('SLOT_NOT_FOUND', `Aucun créneau ne correspond à l'identifiant ${slotId}.`);
  }
}

export class SlotAlreadyBookedError extends DomainError {
  constructor() {
    super(
      'SLOT_ALREADY_BOOKED',
      'Ce créneau vient d\'être réservé. Merci d\'en choisir un autre.',
    );
  }
}

export class SlotNoLongerBookableError extends DomainError {
  constructor() {
    super(
      'SLOT_NO_LONGER_BOOKABLE',
      'Ce créneau est déjà passé et ne peut plus être réservé.',
    );
  }
}

export class BookingQuotaReachedError extends DomainError {
  constructor(maximum: number) {
    super(
      'BOOKING_QUOTA_REACHED',
      `Vous avez déjà ${maximum} rendez-vous à venir. Honorez-en un, ou annulez-le, avant d'en réserver un nouveau.`,
    );
  }
}
