import { Slot } from '../entities/slot.js';
import { TimeRange } from '../value-objects/time-range.js';

const MILLISECONDS_PER_MINUTE = 60_000;

export interface OpeningHours {
  /** Heure d'ouverture, dans le fuseau du salon. */
  opensAtHour: number;
  /** Heure de fermeture : aucun créneau ne la dépasse. */
  closesAtHour: number;
  slotDurationInMinutes: number;
  /** Jours de fermeture, au format Date#getDay (0 = dimanche). */
  closedWeekdays: number[];
  /**
   * Fermetures exceptionnelles au format « MM-JJ », donc reconduites chaque
   * année. Les fêtes mobiles n'y entrent pas : elles demanderaient un calendrier
   * complet là où le salon n'a qu'une poignée de dates fixes.
   */
  closedDates: string[];
}

/**
 * Découpe les journées d'ouverture en créneaux consécutifs.
 * Sert à alimenter l'agenda du salon.
 */
export class SlotPlanner {
  constructor(private readonly openingHours: OpeningHours) {}

  plan(firstDay: Date, numberOfDays: number): Slot[] {
    const planned: Slot[] = [];

    for (let offset = 0; offset < numberOfDays; offset += 1) {
      const day = new Date(
        firstDay.getFullYear(),
        firstDay.getMonth(),
        firstDay.getDate() + offset,
      );

      if (this.isClosedOn(day)) {
        continue;
      }

      planned.push(...this.planDay(day));
    }

    return planned;
  }

  private isClosedOn(day: Date): boolean {
    if (this.openingHours.closedWeekdays.includes(day.getDay())) {
      return true;
    }

    return this.openingHours.closedDates.includes(monthAndDay(day));
  }

  private planDay(day: Date): Slot[] {
    const { opensAtHour, closesAtHour, slotDurationInMinutes } = this.openingHours;
    const closing = this.at(day, closesAtHour);
    const duration = slotDurationInMinutes * MILLISECONDS_PER_MINUTE;

    const planned: Slot[] = [];
    let start = this.at(day, opensAtHour);
    let end = new Date(start.getTime() + duration);

    while (end.getTime() <= closing.getTime()) {
      planned.push(Slot.open(TimeRange.create(start, end)));
      start = end;
      end = new Date(start.getTime() + duration);
    }

    return planned;
  }

  private at(day: Date, hour: number): Date {
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0, 0);
  }
}

function monthAndDay(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');

  return `${month}-${String(day.getDate()).padStart(2, '0')}`;
}
