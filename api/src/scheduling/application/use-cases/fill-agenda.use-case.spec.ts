import { beforeEach, describe, expect, it } from 'vitest';
import { InMemorySlotRepository } from '../../infrastructure/persistence/in-memory/in-memory-slot.repository.js';
import {
  AGENDA_HORIZON_IN_DAYS,
  FillAgenda,
  SALON_OPENING_HOURS,
} from './fill-agenda.use-case.js';

describe('FillAgenda', () => {
  // L'horizon de deux semaines couvre ici le 25 décembre 2026, un vendredi.
  const firstDay = new Date(2026, 11, 14);

  let slots: InMemorySlotRepository;
  let fillAgenda: FillAgenda;

  beforeEach(() => {
    slots = new InMemorySlotRepository();
    fillAgenda = new FillAgenda(slots, SALON_OPENING_HOURS);
  });

  it("n'ouvre pas le salon un jour de fermeture exceptionnelle", async () => {
    await fillAgenda.execute(firstDay, AGENDA_HORIZON_IN_DAYS);

    const christmas = (await slots.search({})).filter(
      (slot) =>
        slot.period.startsAt.getMonth() === 11 && slot.period.startsAt.getDate() === 25,
    );

    expect(christmas).toEqual([]);
  });

  it('laisse en place les créneaux déjà ouverts', async () => {
    const first = await fillAgenda.execute(firstDay, AGENDA_HORIZON_IN_DAYS);
    const second = await fillAgenda.execute(firstDay, AGENDA_HORIZON_IN_DAYS);

    expect(second).toEqual({ created: 0, alreadyPresent: first.created });
  });
});
