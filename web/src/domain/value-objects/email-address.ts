import { InvalidEmailAddressError } from '../errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_LENGTH = 254;

export class EmailAddress {
  private constructor(readonly value: string) {}

  static create(raw: string): EmailAddress {
    const normalized = raw.trim().toLowerCase();
    if (normalized.length > MAX_LENGTH || !EMAIL_PATTERN.test(normalized)) {
      throw new InvalidEmailAddressError();
    }

    return new EmailAddress(normalized);
  }

  static isValid(raw: string): boolean {
    try {
      EmailAddress.create(raw);
      return true;
    } catch {
      return false;
    }
  }

  equals(other: EmailAddress): boolean {
    return this.value === other.value;
  }
}
