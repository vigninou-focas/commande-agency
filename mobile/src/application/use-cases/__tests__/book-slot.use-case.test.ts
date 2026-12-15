import { Slot } from '../../../domain/entities/slot';
import { InvalidCustomerNameError, InvalidEmailAddressError } from '../../../domain/errors';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { BookSlot } from '../book-slot.use-case';
import { InMemoryBookingRepository } from './in-memory-repositories';

const slot = Slot.restore({
  id: 'slot-1',
  period: TimeRange.create(
    new Date('2026-12-16T08:00:00.000Z'),
    new Date('2026-12-16T08:45:00.000Z'),
  ),
  available: true,
});

describe('BookSlot', () => {
  it('enregistre la réservation avec des données normalisées', async () => {
    const repository = new InMemoryBookingRepository([slot]);
    const useCase = new BookSlot(repository);

    const booking = await useCase.execute({
      slotId: 'slot-1',
      customerName: '  Camille   Durand ',
      customerEmail: ' Camille.Durand@Example.COM ',
    });

    expect(booking.customer.name.value).toBe('Camille Durand');
    expect(booking.customer.email.value).toBe('camille.durand@example.com');
    expect(booking.slot.id).toBe('slot-1');
  });

  it('refuse un e-mail invalide sans solliciter le dépôt', async () => {
    const repository = new InMemoryBookingRepository([slot]);
    const useCase = new BookSlot(repository);

    await expect(
      useCase.execute({
        slotId: 'slot-1',
        customerName: 'Camille Durand',
        customerEmail: 'camille.durand',
      }),
    ).rejects.toThrow(InvalidEmailAddressError);
    expect(repository.placed).toHaveLength(0);
  });

  it('refuse un nom trop court sans solliciter le dépôt', async () => {
    const repository = new InMemoryBookingRepository([slot]);
    const useCase = new BookSlot(repository);

    await expect(
      useCase.execute({
        slotId: 'slot-1',
        customerName: 'C',
        customerEmail: 'camille.durand@example.com',
      }),
    ).rejects.toThrow(InvalidCustomerNameError);
    expect(repository.placed).toHaveLength(0);
  });

  it('laisse remonter le conflit lorsqu\'un autre client a pris le créneau', async () => {
    const repository = new InMemoryBookingRepository([slot]);
    repository.failNextPlacement(new Error('Ce créneau vient d\'être réservé.'));
    const useCase = new BookSlot(repository);

    await expect(
      useCase.execute({
        slotId: 'slot-1',
        customerName: 'Camille Durand',
        customerEmail: 'camille.durand@example.com',
      }),
    ).rejects.toThrow('Ce créneau vient d\'être réservé.');
  });
});
