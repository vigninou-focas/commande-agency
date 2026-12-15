import type { ThrottlerOptions } from '@nestjs/throttler';

const ONE_MINUTE = 60_000;

/** Plafond général, pensé pour absorber la navigation normale d'un client. */
export const DEFAULT_THROTTLE: ThrottlerOptions[] = [
  { name: 'default', ttl: ONE_MINUTE, limit: 120 },
];

/** Écriture : limite basse, une réservation reste un geste rare. */
export const BOOKING_WRITE_THROTTLE = { default: { ttl: ONE_MINUTE, limit: 10 } };

/**
 * Lecture des réservations par e-mail : sans authentification, l'endpoint se
 * prête à l'énumération d'adresses. Le plafond la rend coûteuse.
 */
export const BOOKING_READ_THROTTLE = { default: { ttl: ONE_MINUTE, limit: 20 } };
