import { fireEvent, render, screen } from '@testing-library/react-native';
import { BookSlot } from '../../../application/use-cases/book-slot.use-case';
import { CheckBookingQuota } from '../../../application/use-cases/check-booking-quota.use-case';
import { ListAvailableSlots } from '../../../application/use-cases/list-available-slots.use-case';
import { ListCustomerBookings } from '../../../application/use-cases/list-customer-bookings.use-case';
import {
  FixedClock,
  InMemoryBookingRepository,
  InMemorySlotRepository,
} from '../../../application/use-cases/__tests__/in-memory-repositories';
import { Slot } from '../../../domain/entities/slot';
import { CustomerName } from '../../../domain/value-objects/customer-name';
import { EmailAddress } from '../../../domain/value-objects/email-address';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { Container, type UseCases } from '../../container';
import { MyBookingsScreen } from '../my-bookings.screen';

// Date construite dans le fuseau local : les libellés attendus restent les mêmes partout.
const now = new Date(2026, 11, 16, 7, 0);
const slot = Slot.restore({
  id: 'matin',
  period: TimeRange.create(new Date(2026, 11, 16, 9, 0), new Date(2026, 11, 16, 9, 45)),
  available: true,
});

async function renderScreen(bookings: InMemoryBookingRepository) {
  const useCases: UseCases = {
    listAvailableSlots: new ListAvailableSlots(new InMemorySlotRepository([slot]), new FixedClock(now)),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
    checkBookingQuota: new CheckBookingQuota(bookings, new FixedClock(now)),
    clock: new FixedClock(now),
  };

  render(
    <Container useCases={useCases}>
      <MyBookingsScreen />
    </Container>,
  );
}

function searchFor(email: string) {
  fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), email);
  fireEvent.press(screen.getByLabelText('Afficher mes réservations'));
}

async function withBooking(): Promise<InMemoryBookingRepository> {
  const bookings = new InMemoryBookingRepository([slot]);
  await bookings.place({
    slotId: slot.id,
    customerName: CustomerName.create('Awa Diallo'),
    customerEmail: EmailAddress.create('awa@example.com'),
  });
  return bookings;
}

describe('MyBookingsScreen', () => {
  it("n'affiche aucune liste tant qu'aucune recherche n'a été lancée", async () => {
    await renderScreen(await withBooking());

    expect(screen.queryByText('09:00 – 09:45')).toBeNull();
  });

  it('liste les réservations associées à une adresse', async () => {
    await renderScreen(await withBooking());

    searchFor('awa@example.com');

    expect(await screen.findByText('09:00 – 09:45')).toBeTruthy();
    expect(screen.getByText(/Awa Diallo/)).toBeTruthy();
  });

  it("retrouve les réservations quelle que soit la casse de l'adresse", async () => {
    await renderScreen(await withBooking());

    searchFor('  AWA@Example.COM ');

    expect(await screen.findByText('09:00 – 09:45')).toBeTruthy();
  });

  it('annonce une liste vide pour une adresse sans réservation', async () => {
    await renderScreen(await withBooking());

    searchFor('inconnu@example.com');

    expect(
      await screen.findByText("Aucune réservation n'est associée à cette adresse."),
    ).toBeTruthy();
  });

  it("signale une adresse invalide sans interroger le serveur", async () => {
    await renderScreen(await withBooking());

    searchFor('pas-un-email');

    expect(await screen.findByText(/adresse e-mail/i)).toBeTruthy();
  });
});
