import { randomUUID } from 'node:crypto';
import { UniqueId } from '../../../shared/domain/unique-id.js';
import { InvalidIdentifierError } from '../errors.js';

export class BookingId extends UniqueId {
  private constructor(value: string) {
    super(value);
  }

  static create(raw: string): BookingId {
    const value = raw.trim();
    if (!UniqueId.isUuid(value)) {
      throw new InvalidIdentifierError('réservation', raw);
    }
    return new BookingId(value.toLowerCase());
  }

  static generate(): BookingId {
    return new BookingId(randomUUID());
  }
}
