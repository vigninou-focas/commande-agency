import { Slot } from '../../../domain/entities/slot.js';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../../domain/repositories/slot.repository.js';
import { SlotId } from '../../../domain/value-objects/slot-id.js';

/**
 * Dépôt en mémoire. Il permet d'exécuter toute la suite de tests, y compris
 * les scénarios HTTP de bout en bout, sans dépendre d'une base de données.
 */
export class InMemorySlotRepository extends SlotRepository {
  private readonly slots = new Map<string, Slot>();

  constructor(initialSlots: Slot[] = []) {
    super();
    this.reset(initialSlots);
  }

  reset(slots: Slot[]): void {
    this.slots.clear();
    for (const slot of slots) {
      this.slots.set(slot.id.value, slot);
    }
  }

  findById(id: SlotId): Promise<Slot | null> {
    return Promise.resolve(this.slots.get(id.value) ?? null);
  }

  search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    const matching = [...this.slots.values()]
      .filter((slot) => matchesLowerBound(slot, criteria.from))
      .filter((slot) => matchesUpperBound(slot, criteria.to))
      .filter((slot) => criteria.onlyAvailable !== true || slot.isAvailable)
      .sort((a, b) => a.period.startsAt.getTime() - b.period.startsAt.getTime());

    return Promise.resolve(matching);
  }

  save(slot: Slot): Promise<void> {
    this.slots.set(slot.id.value, slot);
    return Promise.resolve();
  }
}

function matchesLowerBound(slot: Slot, from: Date | undefined): boolean {
  return from === undefined || slot.period.startsAt.getTime() >= from.getTime();
}

function matchesUpperBound(slot: Slot, to: Date | undefined): boolean {
  return to === undefined || slot.period.startsAt.getTime() <= to.getTime();
}
