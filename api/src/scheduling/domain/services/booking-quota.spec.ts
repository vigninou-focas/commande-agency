import { describe, expect, it } from 'vitest';
import { hasReachedBookingQuota, MAX_UPCOMING_BOOKINGS_PER_CUSTOMER } from './booking-quota.js';

describe('Quota de réservations', () => {
  it('laisse passer tant que le compte est sous la limite', () => {
    for (let compte = 0; compte < MAX_UPCOMING_BOOKINGS_PER_CUSTOMER; compte += 1) {
      expect(hasReachedBookingQuota(compte)).toBe(false);
    }
  });

  it('bloque dès que la limite est atteinte', () => {
    expect(hasReachedBookingQuota(MAX_UPCOMING_BOOKINGS_PER_CUSTOMER)).toBe(true);
  });

  it('bloque aussi au-delà, si le compte a pu déborder', () => {
    expect(hasReachedBookingQuota(MAX_UPCOMING_BOOKINGS_PER_CUSTOMER + 1)).toBe(true);
  });
});
