import { InvalidEmailAddressError } from '../errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_LENGTH = 254;

export class EmailAddress {
  private constructor(readonly value: string) {}

  static create(raw: string): EmailAddress {
    if (!EmailAddress.isValid(raw)) {
      throw new InvalidEmailAddressError(raw);
    }
    return new EmailAddress(EmailAddress.normalize(raw));
  }

  /**
   * Répond sans lever, pour les écrans qui interrogent une saisie en cours : la
   * règle reste celle de `create`, elle n'est pas réécrite ailleurs.
   */
  static isValid(raw: string): boolean {
    const normalized = EmailAddress.normalize(raw);

    return normalized.length <= MAX_LENGTH && EMAIL_PATTERN.test(normalized);
  }

  private static normalize(raw: string): string {
    return raw.trim().toLowerCase();
  }

  equals(other: EmailAddress): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
