import { Slot } from '../../domain/entities/slot';
import { SlotRepository } from '../../domain/repositories/slot.repository';
import { Clock } from '../clock';

export interface ListAvailableSlotsQuery {
  from?: Date;
  to?: Date;
  /** Par défaut l'agenda complet est renvoyé, l'écran distinguant lui-même les créneaux pris. */
  onlyAvailable?: boolean;
}

export class ListAvailableSlots {
  constructor(
    private readonly slots: SlotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(query: ListAvailableSlotsQuery = {}): Promise<Slot[]> {
    const found = await this.slots.search({
      from: query.from ?? this.clock.now(),
      to: query.to,
      onlyAvailable: query.onlyAvailable ?? false,
    });

    return [...found].sort(
      (left, right) => left.period.startsAt.getTime() - right.period.startsAt.getTime(),
    );
  }
}
