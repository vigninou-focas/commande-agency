const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export abstract class UniqueId {
  protected constructor(readonly value: string) {}

  static isUuid(candidate: string): boolean {
    return UUID_PATTERN.test(candidate);
  }

  equals(other: UniqueId): boolean {
    return this.constructor === other.constructor && this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
