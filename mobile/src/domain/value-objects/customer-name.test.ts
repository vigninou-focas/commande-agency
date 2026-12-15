import { InvalidCustomerNameError } from '../errors';
import { CustomerName } from './customer-name';

describe('CustomerName', () => {
  it('réduit les espaces multiples à un seul', () => {
    expect(CustomerName.create('  Camille   Durand  ').value).toBe('Camille Durand');
  });

  it('accepte un nom de deux caractères', () => {
    expect(CustomerName.create('Li').value).toBe('Li');
  });

  it('refuse un nom trop court', () => {
    expect(() => CustomerName.create(' A ')).toThrow(InvalidCustomerNameError);
  });

  it('refuse un nom de plus de 80 caractères', () => {
    expect(() => CustomerName.create('a'.repeat(81))).toThrow(InvalidCustomerNameError);
  });

  it('expose le code INVALID_CUSTOMER_NAME', () => {
    expect.assertions(1);
    try {
      CustomerName.create('');
    } catch (error) {
      expect((error as InvalidCustomerNameError).code).toBe('INVALID_CUSTOMER_NAME');
    }
  });
});
