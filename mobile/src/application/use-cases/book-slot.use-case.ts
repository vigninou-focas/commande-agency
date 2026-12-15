import { Booking } from '../../domain/entities/booking';
import { BookingRepository } from '../../domain/repositories/booking.repository';
import { CustomerName } from '../../domain/value-objects/customer-name';
import { EmailAddress } from '../../domain/value-objects/email-address';

export interface BookSlotCommand {
  slotId: string;
  customerName: string;
  customerEmail: string;
}

export class BookSlot {
  constructor(private readonly bookings: BookingRepository) {}

  async execute(command: BookSlotCommand): Promise<Booking> {
    const customerName = CustomerName.create(command.customerName);
    const customerEmail = EmailAddress.create(command.customerEmail);

    return this.bookings.place({
      slotId: command.slotId,
      customerName,
      customerEmail,
    });
  }
}
