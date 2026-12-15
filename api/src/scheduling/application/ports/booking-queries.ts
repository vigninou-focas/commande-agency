import { EmailAddress } from '../../domain/value-objects/email-address.js';

/** Projection de lecture : une réservation accompagnée du créneau qu'elle occupe. */
export interface CustomerBookingRecord {
  bookingId: string;
  slotId: string;
  startsAt: Date;
  endsAt: Date;
  customerName: string;
  customerEmail: string;
  placedAt: Date;
}

/**
 * Côté lecture du contexte. Interroger les réservations d'un client traverse
 * deux tables sans modifier quoi que ce soit : passer par l'agrégat n'apporterait
 * rien ici, d'où un port dédié.
 */
export abstract class BookingQueries {
  abstract listForCustomer(email: EmailAddress): Promise<CustomerBookingRecord[]>;
}
