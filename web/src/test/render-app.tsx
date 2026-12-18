import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { BookSlot } from '../application/use-cases/book-slot.use-case';
import { ListAvailableSlots } from '../application/use-cases/list-available-slots.use-case';
import { ListCustomerBookings } from '../application/use-cases/list-customer-bookings.use-case';
import type { Slot } from '../domain/entities/slot';
import { InMemoryBookingRepository } from '../infrastructure/in-memory/in-memory-booking.repository';
import { InMemorySlotRepository } from '../infrastructure/in-memory/in-memory-slot.repository';
import { App } from '../app';
import type { UseCases } from '../presentation/container';

export interface RenderOptions {
  slots: Slot[];
  now: Date;
  route?: string;
}

export function renderApp(options: RenderOptions): RenderResult & { useCases: UseCases } {
  const bookings = new InMemoryBookingRepository(options.slots);
  const useCases: UseCases = {
    listAvailableSlots: new ListAvailableSlots(
      new InMemorySlotRepository(options.slots),
      () => options.now,
    ),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
    now: () => options.now,
  };

  const result = render(
    <MemoryRouter initialEntries={[options.route ?? '/']}>
      <App useCases={useCases} />
    </MemoryRouter>,
  );

  return { ...result, useCases };
}
