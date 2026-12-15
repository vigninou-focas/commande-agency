import { Clock } from '../../../shared/application/clock.js';
import { SlotRepository } from '../../domain/repositories/slot.repository.js';
import { toSlotView, type SlotView } from '../views/slot.view.js';

export interface ListSlotsQuery {
  from?: Date;
  to?: Date;
  onlyAvailable?: boolean;
}

export class ListSlots {
  constructor(
    private readonly slots: SlotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(query: ListSlotsQuery = {}): Promise<SlotView[]> {
    // Sans borne basse explicite, on ne renvoie que l'agenda à venir.
    const found = await this.slots.search({
      from: query.from ?? this.clock.now(),
      to: query.to,
      onlyAvailable: query.onlyAvailable ?? false,
    });

    return found.map(toSlotView);
  }
}
