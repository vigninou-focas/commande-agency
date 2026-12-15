import { CustomerName } from './customer-name.js';
import { EmailAddress } from './email-address.js';

export class Customer {
  private constructor(
    readonly name: CustomerName,
    readonly email: EmailAddress,
  ) {}

  static create(name: string, email: string): Customer {
    return new Customer(CustomerName.create(name), EmailAddress.create(email));
  }
}
