import { describe, expect, it } from 'vitest';
import { SlotPlanner, type OpeningHours } from './slot-planner.js';

const OPENING_HOURS: OpeningHours = {
  opensAtHour: 9,
  closesAtHour: 12,
  slotDurationInMinutes: 45,
  closedWeekdays: [0],
  closedDates: [],
};

describe('SlotPlanner', () => {
  // 14 décembre 2026 est un lundi.
  const monday = new Date(2026, 11, 14);

  it('découpe la journée en créneaux consécutifs', () => {
    const planned = new SlotPlanner(OPENING_HOURS).plan(monday, 1);

    expect(planned).toHaveLength(4);
    expect(planned[0]?.period.startsAt.getHours()).toBe(9);
    expect(planned[0]?.period.durationInMinutes).toBe(45);
    expect(planned.at(-1)?.period.endsAt.getHours()).toBe(12);
  });

  it('enchaîne les créneaux sans trou ni chevauchement', () => {
    const planned = new SlotPlanner(OPENING_HOURS).plan(monday, 1);

    for (let index = 1; index < planned.length; index += 1) {
      expect(planned[index]?.period.startsAt.getTime()).toBe(
        planned[index - 1]?.period.endsAt.getTime(),
      );
    }
  });

  it('ne dépasse jamais l\'heure de fermeture', () => {
    const planned = new SlotPlanner({
      ...OPENING_HOURS,
      slotDurationInMinutes: 50,
    }).plan(monday, 1);

    expect(planned).toHaveLength(3);
    expect(planned.at(-1)?.period.endsAt.getHours()).toBeLessThanOrEqual(12);
  });

  it('saute les jours de fermeture', () => {
    const planned = new SlotPlanner(OPENING_HOURS).plan(monday, 7);
    const plannedWeekdays = new Set(
      planned.map((slot) => slot.period.startsAt.getDay()),
    );

    expect(plannedWeekdays.has(0)).toBe(false);
    expect(planned).toHaveLength(6 * 4);
  });

  it('saute les fermetures exceptionnelles', () => {
    // 25 décembre 2026 : un vendredi, donc un jour ouvré de la semaine du 21.
    const planned = new SlotPlanner({
      ...OPENING_HOURS,
      closedDates: ['12-25'],
    }).plan(new Date(2026, 11, 21), 7);
    const plannedDates = new Set(planned.map((slot) => slot.period.startsAt.getDate()));

    expect(plannedDates.has(25)).toBe(false);
    expect(plannedDates.has(24)).toBe(true);
    expect(planned).toHaveLength(5 * 4);
  });

  it('ouvre tous les créneaux comme disponibles', () => {
    const planned = new SlotPlanner(OPENING_HOURS).plan(monday, 1);

    expect(planned.every((slot) => slot.isAvailable)).toBe(true);
  });
});
