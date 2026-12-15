import { randomUUID } from 'node:crypto';
import { UniqueId } from '../../../shared/domain/unique-id.js';
import { InvalidIdentifierError } from '../errors.js';

export class SlotId extends UniqueId {
  private constructor(value: string) {
    super(value);
  }

  static create(raw: string): SlotId {
    const value = raw.trim();
    if (!UniqueId.isUuid(value)) {
      throw new InvalidIdentifierError('créneau', raw);
    }
    return new SlotId(value.toLowerCase());
  }

  static generate(): SlotId {
    return new SlotId(randomUUID());
  }
}
