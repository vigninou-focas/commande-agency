import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Clock } from '../application/clock';
import { BookSlot } from '../application/use-cases/book-slot.use-case';
import { CheckBookingQuota } from '../application/use-cases/check-booking-quota.use-case';
import { ListAvailableSlots } from '../application/use-cases/list-available-slots.use-case';
import { ListCustomerBookings } from '../application/use-cases/list-customer-bookings.use-case';
import { env } from '../infrastructure/config/env';
import { ApiBookingRepository } from '../infrastructure/http/api-booking.repository';
import { ApiSlotRepository } from '../infrastructure/http/api-slot.repository';
import { HttpClient } from '../infrastructure/http/http-client';
import { SystemClock } from '../infrastructure/system-clock';

export interface UseCases {
  listAvailableSlots: ListAvailableSlots;
  bookSlot: BookSlot;
  listCustomerBookings: ListCustomerBookings;
  checkBookingQuota: CheckBookingQuota;
  /**
   * Les écrans en ont besoin autant que les cas d'usage : savoir si un créneau
   * est encore réservable est une question d'heure courante. L'exposer ici est
   * ce qui permet de rejouer un scénario à un instant fixé.
   */
  clock: Clock;
}

export function createUseCases(): UseCases {
  const http = new HttpClient(env.apiUrl);
  const slots = new ApiSlotRepository(http);
  const bookings = new ApiBookingRepository(http);
  const clock = new SystemClock();

  return {
    listAvailableSlots: new ListAvailableSlots(slots, clock),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
    checkBookingQuota: new CheckBookingQuota(bookings, clock),
    clock,
  };
}

const UseCasesContext = createContext<UseCases | null>(null);

interface ContainerProps {
  children: ReactNode;
  /** Les tests injectent ici des cas d'usage adossés à des dépôts en mémoire. */
  useCases?: UseCases;
}

export function Container({ children, useCases }: ContainerProps) {
  const value = useMemo(() => useCases ?? createUseCases(), [useCases]);

  return <UseCasesContext.Provider value={value}>{children}</UseCasesContext.Provider>;
}

export function useUseCases(): UseCases {
  const useCases = useContext(UseCasesContext);
  if (useCases === null) {
    throw new Error('Les cas d\'usage ne sont accessibles qu\'à l\'intérieur du Container.');
  }
  return useCases;
}
