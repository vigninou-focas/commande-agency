import { BookingRepository } from '../../domain/repositories/booking.repository';
import { assessQuota, type QuotaStatus } from '../../domain/services/booking-quota';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { Clock } from '../clock';

/**
 * Dit à l'écran si une adresse a déjà atteint son plafond de rendez-vous à
 * venir, afin qu'il puisse le signaler avant l'envoi.
 *
 * Ce contrôle est un confort, pas une garantie : il renseigne l'utilisateur,
 * tandis que l'API reste seule juge au moment d'écrire. Deux appareils en
 * même temps, et seule la base peut trancher.
 */
export class CheckBookingQuota {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async execute(rawEmail: string): Promise<QuotaStatus> {
    const email = EmailAddress.create(rawEmail);

    const [policy, existing] = await Promise.all([
      this.bookings.readPolicy(),
      this.bookings.findByCustomerEmail(email),
    ]);

    return assessQuota(existing, policy, this.clock.now());
  }
}
