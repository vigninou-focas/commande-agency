import { describe, expect, it } from 'vitest';
import { InvalidEmailAddressError } from '../errors';
import { EmailAddress } from './email-address';

describe('EmailAddress', () => {
  it('normalise la casse et les espaces', () => {
    expect(EmailAddress.create(' Awa.Diallo@Example.COM ').value).toBe(
      'awa.diallo@example.com',
    );
  });

  it.each(['', 'awa', 'awa@', '@example.com', 'awa@example'])(
    'rejette « %s »',
    (candidate) => {
      expect(() => EmailAddress.create(candidate)).toThrow(InvalidEmailAddressError);
    },
  );

  it('expose une vérification sans exception pour la saisie en direct', () => {
    expect(EmailAddress.isValid('awa@example.com')).toBe(true);
    expect(EmailAddress.isValid('awa@')).toBe(false);
  });
});
