import type { Slot } from '../../domain/entities/slot';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../domain/repositories/slot.repository';

/** Adaptateur sans réseau, utilisé par les tests. */
export class InMemorySlotRepository extends SlotRepository {
  constructor(private slots: Slot[] = []) {
    super();
  }

  reset(slots: Slot[]): void {
    this.slots = slots;
  }

  search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    const matching = this.slots
      .filter(
        (slot) =>
          criteria.from === undefined ||
          slot.period.startsAt.getTime() >= criteria.from.getTime(),
      )
      .filter(
        (slot) =>
          criteria.to === undefined ||
          slot.period.startsAt.getTime() <= criteria.to.getTime(),
      )
      .filter((slot) => criteria.onlyAvailable !== true || slot.available);

    return Promise.resolve(matching);
  }
}
