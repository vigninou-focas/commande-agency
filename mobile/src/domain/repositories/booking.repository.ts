import { Booking } from '../entities/booking';
import { CustomerName } from '../value-objects/customer-name';
import { BookingPolicy } from '../services/booking-quota';
import { EmailAddress } from '../value-objects/email-address';

export interface PlaceBookingRequest {
  slotId: string;
  customerName: CustomerName;
  customerEmail: EmailAddress;
}

export abstract class BookingRepository {
  abstract place(request: PlaceBookingRequest): Promise<Booking>;

  abstract findByCustomerEmail(email: EmailAddress): Promise<Booking[]>;

  /** Limite de rendez-vous à venir, telle que l'API l'applique. */
  abstract readPolicy(): Promise<BookingPolicy>;
}
