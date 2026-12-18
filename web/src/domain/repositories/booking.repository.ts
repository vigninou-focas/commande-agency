import type { Booking } from '../entities/booking';
import type { BookingPolicy } from '../services/booking-quota';
import type { CustomerName } from '../value-objects/customer-name';
import type { EmailAddress } from '../value-objects/email-address';

export interface BookingRequest {
  slotId: string;
  customerName: CustomerName;
  customerEmail: EmailAddress;
}

export abstract class BookingRepository {
  abstract place(request: BookingRequest): Promise<Booking>;

  abstract listForCustomer(email: EmailAddress): Promise<Booking[]>;

  /** Limite de rendez-vous à venir, telle que l'API l'applique. */
  abstract readPolicy(): Promise<BookingPolicy>;
}
