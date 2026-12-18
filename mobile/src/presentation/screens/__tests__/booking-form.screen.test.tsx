import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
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
import { HttpError } from '../../../infrastructure/http/http-client';
import { Container, type UseCases } from '../../container';
import { BookingFormScreen } from '../booking-form.screen';

// Date construite dans le fuseau local : les libellés attendus restent les mêmes partout.
const now = new Date(2026, 11, 16, 7, 0);
const slot = Slot.restore({
  id: 'matin',
  period: TimeRange.create(new Date(2026, 11, 16, 9, 0), new Date(2026, 11, 16, 9, 45)),
  available: true,
});

function renderForm(bookings: InMemoryBookingRepository, handlers: Partial<Handlers> = {}) {
  const useCases: UseCases = {
    listAvailableSlots: new ListAvailableSlots(new InMemorySlotRepository([slot]), new FixedClock(now)),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
    checkBookingQuota: new CheckBookingQuota(bookings, new FixedClock(now)),
    clock: new FixedClock(now),
  };

  const props: Handlers = {
    onBooked: jest.fn(),
    onClose: jest.fn(),
    onSlotTaken: jest.fn(),
    ...handlers,
  };

  render(
    <Container useCases={useCases}>
      <BookingFormScreen slot={slot} {...props} />
    </Container>,
  );

  return props;
}

interface Handlers {
  onBooked: jest.Mock;
  onClose: jest.Mock;
  onSlotTaken: jest.Mock;
}

/** Créneau d'un autre jour, pour garnir l'agenda d'un client déjà servi. */
function slotStartingOn(day: number): Slot {
  return Slot.restore({
    id: `slot-${day}`,
    period: TimeRange.create(new Date(2026, 11, day, 9, 0), new Date(2026, 11, day, 9, 45)),
    available: true,
  });
}

function fillAndSubmit(name = 'Awa Diallo', email = 'awa@example.com') {
  fireEvent.changeText(screen.getByLabelText('Nom complet'), name);
  fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), email);
  fireEvent.press(screen.getByLabelText('Confirmer la réservation'));
}

describe('BookingFormScreen', () => {
  it('rappelle le créneau choisi avant toute saisie', () => {
    renderForm(new InMemoryBookingRepository([slot]));

    expect(screen.getByText('09:00 – 09:45')).toBeTruthy();
    expect(screen.getByText('mercredi 16 décembre 2026')).toBeTruthy();
  });

  it('confirme la réservation et transmet les valeurs normalisées', async () => {
    const bookings = new InMemoryBookingRepository([slot]);
    const { onBooked } = renderForm(bookings);

    fillAndSubmit('  Awa   Diallo ', 'AWA@Example.COM');

    expect(await screen.findByText('Réservation confirmée')).toBeTruthy();
    expect(onBooked).toHaveBeenCalled();
    expect(bookings.placed).toHaveLength(1);
    expect(bookings.placed[0]?.customerName.value).toBe('Awa Diallo');
    expect(bookings.placed[0]?.customerEmail.value).toBe('awa@example.com');
  });

  it('refuse une saisie invalide sans appeler le serveur', async () => {
    const bookings = new InMemoryBookingRepository([slot]);
    renderForm(bookings);

    fillAndSubmit('Awa Diallo', 'pas-un-email');

    expect(await screen.findByText(/adresse e-mail/i)).toBeTruthy();
    expect(bookings.placed).toHaveLength(0);
  });

  it("prévient l'appelant lorsque le créneau vient d'être pris", async () => {
    const bookings = new InMemoryBookingRepository([slot]);
    bookings.failNextPlacement(
      new HttpError('SLOT_ALREADY_BOOKED', "Ce créneau vient d'être réservé.", 409),
    );
    const { onSlotTaken } = renderForm(bookings);

    fillAndSubmit();

    expect(await screen.findByText("Ce créneau vient d'être réservé.")).toBeTruthy();
    await waitFor(() => expect(onSlotTaken).toHaveBeenCalled());
  });

  it("verrouille l'envoi quand l'adresse a atteint son plafond", async () => {
    const dejaPris = [slotStartingOn(17), slotStartingOn(18)];
    const bookings = new InMemoryBookingRepository(
      [slot, ...dejaPris],
      new FixedClock(now),
      { maxUpcomingBookings: 2 },
    );
    for (const pris of dejaPris) {
      await bookings.place({
        slotId: pris.id,
        customerName: CustomerName.create('Awa Diallo'),
        customerEmail: EmailAddress.create('awa@example.com'),
      });
    }
    renderForm(bookings);

    fireEvent.changeText(screen.getByLabelText('Nom complet'), 'Awa Diallo');
    fireEvent.changeText(screen.getByLabelText('Adresse e-mail'), 'awa@example.com');

    expect(await screen.findByText(/déjà 2 rendez-vous à venir/)).toBeTruthy();
    expect(screen.getByLabelText('Confirmer la réservation')).toBeDisabled();
    expect(bookings.placed).toHaveLength(2);
  });

  it('ferme le formulaire sur demande', () => {
    const { onClose } = renderForm(new InMemoryBookingRepository([slot]));

    fireEvent.press(screen.getByLabelText('Annuler et fermer le formulaire'));

    expect(onClose).toHaveBeenCalled();
  });
});
