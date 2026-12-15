import type { Slot } from '../../domain/entities/slot';
import type { SlotRepository } from '../../domain/repositories/slot.repository';

export interface ListAvailableSlotsOptions {
  onlyAvailable?: boolean;
  /** Horizon de consultation, en jours à partir d'aujourd'hui. */
  withinDays?: number;
}

const DEFAULT_HORIZON_IN_DAYS = 14;
const MILLISECONDS_PER_DAY = 86_400_000;

export class ListAvailableSlots {
  constructor(
    private readonly slots: SlotRepository,
    private readonly now: () => Date,
  ) {}

  async execute(options: ListAvailableSlotsOptions = {}): Promise<Slot[]> {
    const from = this.now();
    const horizon = options.withinDays ?? DEFAULT_HORIZON_IN_DAYS;

    const found = await this.slots.search({
      from,
      to: new Date(from.getTime() + horizon * MILLISECONDS_PER_DAY),
      onlyAvailable: options.onlyAvailable,
    });

    return found.sort(
      (a, b) => a.period.startsAt.getTime() - b.period.startsAt.getTime(),
    );
  }
}
