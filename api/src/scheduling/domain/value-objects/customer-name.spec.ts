import { describe, expect, it } from 'vitest';
import { InvalidCustomerNameError } from '../errors.js';
import { CustomerName } from './customer-name.js';

describe('CustomerName', () => {
  it('réduit les espaces superflus', () => {
    expect(CustomerName.create('  Awa   Diallo  ').value).toBe('Awa Diallo');
  });

  it('rejette un nom trop court', () => {
    expect(() => CustomerName.create('A')).toThrow(InvalidCustomerNameError);
  });

  it('rejette un nom vide ou composé d\'espaces', () => {
    expect(() => CustomerName.create('   ')).toThrow(InvalidCustomerNameError);
  });

  it('rejette un nom trop long', () => {
    expect(() => CustomerName.create('a'.repeat(81))).toThrow(InvalidCustomerNameError);
  });
});
