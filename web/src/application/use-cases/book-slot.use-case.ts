import type { Booking } from '../../domain/entities/booking';
import type { BookingRepository } from '../../domain/repositories/booking.repository';
import { CustomerName } from '../../domain/value-objects/customer-name';
import { EmailAddress } from '../../domain/value-objects/email-address';

export interface BookSlotCommand {
  slotId: string;
  customerName: string;
  customerEmail: string;
}

export class BookSlot {
  constructor(private readonly bookings: BookingRepository) {}

  /**
   * La saisie est validée avant tout appel réseau : l'utilisateur obtient un
   * message immédiat, et l'API n'est pas sollicitée pour rien.
   */
  async execute(command: BookSlotCommand): Promise<Booking> {
    return this.bookings.place({
      slotId: command.slotId,
      customerName: CustomerName.create(command.customerName),
      customerEmail: EmailAddress.create(command.customerEmail),
    });
  }
}
