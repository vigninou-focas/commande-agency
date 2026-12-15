import { describe, expect, it } from 'vitest';
import { InvalidEmailAddressError } from '../errors.js';
import { EmailAddress } from './email-address.js';

describe('EmailAddress', () => {
  it('normalise la casse et les espaces', () => {
    expect(EmailAddress.create('  Awa.Diallo@Example.COM ').value).toBe(
      'awa.diallo@example.com',
    );
  });

  it('considère deux écritures de la même adresse comme égales', () => {
    const first = EmailAddress.create('kofi@example.com');
    const second = EmailAddress.create('KOFI@EXAMPLE.COM');

    expect(first.equals(second)).toBe(true);
  });

  it.each(['', 'awa', 'awa@', '@example.com', 'awa@example', 'awa diallo@example.com'])(
    'rejette « %s »',
    (candidate) => {
      expect(() => EmailAddress.create(candidate)).toThrow(InvalidEmailAddressError);
    },
  );

  it('rejette une adresse dépassant la longueur maximale', () => {
    const tooLong = `${'a'.repeat(250)}@example.com`;

    expect(() => EmailAddress.create(tooLong)).toThrow(InvalidEmailAddressError);
  });
});
