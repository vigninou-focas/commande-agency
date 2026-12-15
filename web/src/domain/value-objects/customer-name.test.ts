import { describe, expect, it } from 'vitest';
import { InvalidCustomerNameError } from '../errors';
import { CustomerName } from './customer-name';

describe('CustomerName', () => {
  it('réduit les espaces superflus', () => {
    expect(CustomerName.create('  Awa   Diallo ').value).toBe('Awa Diallo');
  });

  it('rejette un nom trop court ou trop long', () => {
    expect(() => CustomerName.create('A')).toThrow(InvalidCustomerNameError);
    expect(() => CustomerName.create('a'.repeat(81))).toThrow(InvalidCustomerNameError);
  });
});
