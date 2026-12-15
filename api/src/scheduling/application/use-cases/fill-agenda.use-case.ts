import { SlotRepository } from '../../domain/repositories/slot.repository.js';
import { SlotPlanner, type OpeningHours } from '../../domain/services/slot-planner.js';

/** Horaires du salon, dans le fuseau du serveur. */
export const SALON_OPENING_HOURS: OpeningHours = {
  opensAtHour: 9,
  closesAtHour: 18,
  slotDurationInMinutes: 45,
  closedWeekdays: [0], // fermé le dimanche
  closedDates: ['01-01', '05-01', '12-25'],
};

export const AGENDA_HORIZON_IN_DAYS = 14;

export interface FillAgendaReport {
  created: number;
  alreadyPresent: number;
}

/**
 * Ouvre l'agenda sur un horizon de quelques jours. L'heure de début identifie
 * le créneau : un créneau déjà présent est laissé en place au lieu d'être
 * réécrit, ce qui rend le remplissage rejouable sans perdre les réservations.
 */
export class FillAgenda {
  constructor(
    private readonly slots: SlotRepository,
    private readonly openingHours: OpeningHours,
  ) {}

  async execute(firstDay: Date, numberOfDays: number): Promise<FillAgendaReport> {
    const planned = new SlotPlanner(this.openingHours).plan(firstDay, numberOfDays);

    const existing = await this.slots.search({
      from: planned[0]?.period.startsAt,
      to: planned.at(-1)?.period.startsAt,
    });
    const alreadyPlanned = new Set(
      existing.map((slot) => slot.period.startsAt.getTime()),
    );

    const missing = planned.filter(
      (slot) => !alreadyPlanned.has(slot.period.startsAt.getTime()),
    );

    for (const slot of missing) {
      await this.slots.save(slot);
    }

    return { created: missing.length, alreadyPresent: alreadyPlanned.size };
  }
}
