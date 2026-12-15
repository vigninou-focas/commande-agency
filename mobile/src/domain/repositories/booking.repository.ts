import { Booking } from '../entities/booking';
import { CustomerName } from '../value-objects/customer-name';
import { EmailAddress } from '../value-objects/email-address';

export interface PlaceBookingRequest {
  slotId: string;
  customerName: CustomerName;
  customerEmail: EmailAddress;
}

export abstract class BookingRepository {
  abstract place(request: PlaceBookingRequest): Promise<Booking>;

  abstract findByCustomerEmail(email: EmailAddress): Promise<Booking[]>;
}
