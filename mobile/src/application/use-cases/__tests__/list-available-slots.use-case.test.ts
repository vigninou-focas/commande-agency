import { Slot } from '../../../domain/entities/slot';
import { TimeRange } from '../../../domain/value-objects/time-range';
import { ListAvailableSlots } from '../list-available-slots.use-case';
import { FailingSlotRepository, FixedClock, InMemorySlotRepository } from './in-memory-repositories';

const now = new Date('2026-12-16T07:00:00.000Z');

function slotAt(id: string, isoStart: string, available = true): Slot {
  const startsAt = new Date(isoStart);
  return Slot.restore({
    id,
    period: TimeRange.create(startsAt, new Date(startsAt.getTime() + 45 * 60_000)),
    available,
  });
}

describe('ListAvailableSlots', () => {
  it('trie les créneaux par heure de début croissante', async () => {
    const repository = new InMemorySlotRepository([
      slotAt('late', '2026-12-16T10:00:00.000Z'),
      slotAt('early', '2026-12-16T08:00:00.000Z'),
    ]);
    const useCase = new ListAvailableSlots(repository, new FixedClock(now));

    const slots = await useCase.execute();

    expect(slots.map((slot) => slot.id)).toEqual(['early', 'late']);
  });

  it('borne la recherche à l\'instant courant en l\'absence de date de début', async () => {
    const repository = new InMemorySlotRepository([]);
    const useCase = new ListAvailableSlots(repository, new FixedClock(now));

    await useCase.execute();

    expect(repository.criteria[0]).toEqual({ from: now, to: undefined, onlyAvailable: false });
  });

  it('restreint aux créneaux libres lorsque la requête le demande', async () => {
    const repository = new InMemorySlotRepository([
      slotAt('libre', '2026-12-16T08:00:00.000Z'),
      slotAt('pris', '2026-12-16T09:00:00.000Z', false),
    ]);
    const useCase = new ListAvailableSlots(repository, new FixedClock(now));

    const slots = await useCase.execute({ onlyAvailable: true });

    expect(slots.map((slot) => slot.id)).toEqual(['libre']);
  });

  it('écarte les créneaux hors de la fenêtre demandée', async () => {
    const repository = new InMemorySlotRepository([
      slotAt('dans', '2026-12-16T08:00:00.000Z'),
      slotAt('apres', '2026-12-20T08:00:00.000Z'),
    ]);
    const useCase = new ListAvailableSlots(repository, new FixedClock(now));

    const slots = await useCase.execute({ to: new Date('2026-12-17T00:00:00.000Z') });

    expect(slots.map((slot) => slot.id)).toEqual(['dans']);
  });

  it('laisse remonter les pannes du dépôt', async () => {
    const useCase = new ListAvailableSlots(
      new FailingSlotRepository(new Error('serveur injoignable')),
      new FixedClock(now),
    );

    await expect(useCase.execute()).rejects.toThrow('serveur injoignable');
  });
});
