import { render, screen } from '@testing-library/react-native';
import { BookSlot } from '../../../application/use-cases/book-slot.use-case';
import { CheckBookingQuota } from '../../../application/use-cases/check-booking-quota.use-case';
import { ListAvailableSlots } from '../../../application/use-cases/list-available-slots.use-case';
import { ListCustomerBookings } from '../../../application/use-cases/list-customer-bookings.use-case';
import {
  FailingSlotRepository,
  FixedClock,
  InMemoryBookingRepository,
  InMemorySlotRepository,
} from '../../../application/use-cases/__tests__/in-memory-repositories';
import { Slot } from '../../../domain/entities/slot';
import { SlotRepository } from '../../../domain/repositories/slot.repository';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { HttpError } from '../../../infrastructure/http/http-client';
import { Container, type UseCases } from '../../container';
import { SlotsScreen } from '../slots.screen';

// Dates construites dans le fuseau local : les libellés attendus restent les mêmes partout.
const now = new Date(2026, 11, 16, 7, 0);

function slotAt(id: string, startsAt: Date, available = true): Slot {
  return Slot.restore({
    id,
    period: TimeRange.create(startsAt, new Date(startsAt.getTime() + 45 * 60_000)),
    available,
  });
}

function buildUseCases(slots: SlotRepository): UseCases {
  const bookings = new InMemoryBookingRepository();

  return {
    listAvailableSlots: new ListAvailableSlots(slots, new FixedClock(now)),
    bookSlot: new BookSlot(bookings),
    listCustomerBookings: new ListCustomerBookings(bookings),
    checkBookingQuota: new CheckBookingQuota(bookings, new FixedClock(now)),
    clock: new FixedClock(now),
  };
}

function renderScreen(slots: SlotRepository) {
  return render(
    <Container useCases={buildUseCases(slots)}>
      <SlotsScreen />
    </Container>,
  );
}

describe('SlotsScreen', () => {
  it('annonce le chargement avant la réponse du dépôt', () => {
    renderScreen(new InMemorySlotRepository([slotAt('matin', new Date(2026, 11, 16, 8, 0))]));

    expect(screen.getByLabelText('Chargement des créneaux')).toBeTruthy();
  });

  it('distingue les créneaux disponibles de ceux qui ne le sont pas', async () => {
    renderScreen(
      new InMemorySlotRepository([
        slotAt('matin', new Date(2026, 11, 16, 8, 0)),
        slotAt('midi', new Date(2026, 11, 16, 12, 0), false),
      ]),
    );

    expect(await screen.findByText('Créneaux à venir')).toBeTruthy();
    expect(screen.getByText('Libre')).toBeTruthy();
    expect(screen.getByText('Pris')).toBeTruthy();
    expect(screen.getAllByText('45 min')).toHaveLength(2);
  });

  it('regroupe sous un seul en-tête les créneaux d\'une même journée', async () => {
    renderScreen(
      new InMemorySlotRepository([
        slotAt('matin', new Date(2026, 11, 16, 8, 0)),
        slotAt('apres-midi', new Date(2026, 11, 16, 15, 0)),
        slotAt('lendemain', new Date(2026, 11, 17, 9, 0)),
      ]),
    );

    expect(await screen.findByText('mercredi 16 décembre 2026')).toBeTruthy();
    expect(screen.getByText('jeudi 17 décembre 2026')).toBeTruthy();
    expect(screen.getByLabelText('Créneau de 08:00 à 08:45, disponible')).toBeTruthy();
  });

  it('affiche un message lorsque l\'agenda est vide', async () => {
    renderScreen(new InMemorySlotRepository([]));

    expect(await screen.findByText("Aucun créneau n'est ouvert pour le moment.")).toBeTruthy();
  });

  it('affiche le message d\'erreur renvoyé par l\'API et propose de réessayer', async () => {
    const failure = new HttpError(
      'NETWORK_UNAVAILABLE',
      'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
      null,
    );
    renderScreen(new FailingSlotRepository(failure));

    expect(await screen.findByText(failure.message)).toBeTruthy();
    expect(screen.getByLabelText('Réessayer')).toBeTruthy();
  });
});
