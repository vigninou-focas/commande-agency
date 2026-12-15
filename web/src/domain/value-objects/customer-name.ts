import { InvalidCustomerNameError } from '../errors';

const MIN_LENGTH = 2;
const MAX_LENGTH = 80;

export class CustomerName {
  private constructor(readonly value: string) {}

  static create(raw: string): CustomerName {
    const normalized = raw.trim().replace(/\s+/g, ' ');
    if (normalized.length < MIN_LENGTH || normalized.length > MAX_LENGTH) {
      throw new InvalidCustomerNameError(MIN_LENGTH, MAX_LENGTH);
    }

    return new CustomerName(normalized);
  }

  static isValid(raw: string): boolean {
    try {
      CustomerName.create(raw);
      return true;
    } catch {
      return false;
    }
  }
}
