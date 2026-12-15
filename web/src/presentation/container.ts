import { createContext, useContext } from 'react';
import { BookSlot } from '../application/use-cases/book-slot.use-case';
import { ListAvailableSlots } from '../application/use-cases/list-available-slots.use-case';
import { ListCustomerBookings } from '../application/use-cases/list-customer-bookings.use-case';
import { apiBaseUrl } from '../infrastructure/config/env';
import { ApiBookingRepository } from '../infrastructure/http/api-booking.repository';
import { ApiSlotRepository } from '../infrastructure/http/api-slot.repository';
import { HttpClient } from '../infrastructure/http/http-client';

export interface UseCases {
  listAvailableSlots: ListAvailableSlots;
  bookSlot: BookSlot;
  listCustomerBookings: ListCustomerBookings;
}

export interface ContainerOptions {
  baseUrl?: string;
  now?: () => Date;
}

/**
 * Unique endroit où les adaptateurs concrets sont assemblés. Les tests
 * injectent leurs propres doubles via le contexte.
 */
export function buildUseCases(options: ContainerOptions = {}): UseCases {
  const http = new HttpClient(options.baseUrl ?? apiBaseUrl());
  const slots = new ApiSlotRepository(http);
  const bookings = new ApiBookingRepository(http);

  return {
    listAvailableSlots: new ListAvailableSlots(slots, options.now ?? (() => new Date())),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
  };
}

export const UseCasesContext = createContext<UseCases | null>(null);

export function useUseCases(): UseCases {
  const useCases = useContext(UseCasesContext);

  if (useCases === null) {
    throw new Error("Aucun conteneur de cas d'usage n'a été fourni.");
  }

  return useCases;
}
