import { InvalidEmailAddressError } from '../errors';
import { EmailAddress } from './email-address';

describe('EmailAddress', () => {
  it('normalise la casse et les espaces superflus', () => {
    expect(EmailAddress.create('  Camille.Durand@Example.COM ').value).toBe(
      'camille.durand@example.com',
    );
  });

  it('considère deux adresses équivalentes après normalisation', () => {
    const left = EmailAddress.create('camille@example.com');
    const right = EmailAddress.create('CAMILLE@example.com');

    expect(left.equals(right)).toBe(true);
  });

  it.each(['', 'camille', 'camille@', '@example.com', 'camille@example', 'a b@example.com'])(
    'refuse l\'adresse « %s »',
    (raw) => {
      expect(() => EmailAddress.create(raw)).toThrow(InvalidEmailAddressError);
    },
  );

  it('expose le code INVALID_EMAIL', () => {
    expect.assertions(1);
    try {
      EmailAddress.create('invalide');
    } catch (error) {
      expect((error as InvalidEmailAddressError).code).toBe('INVALID_EMAIL');
    }
  });
});
