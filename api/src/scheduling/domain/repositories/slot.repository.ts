import { Slot } from '../entities/slot.js';
import { SlotId } from '../value-objects/slot-id.js';

export interface SlotSearchCriteria {
  /** Borne basse incluse sur l'heure de début. */
  from?: Date;
  /** Borne haute incluse sur l'heure de début. */
  to?: Date;
  onlyAvailable?: boolean;
}

export abstract class SlotRepository {
  abstract findById(id: SlotId): Promise<Slot | null>;

  abstract search(criteria: SlotSearchCriteria): Promise<Slot[]>;

  /** Persiste le créneau et la réservation qu'il porte éventuellement. */
  abstract save(slot: Slot): Promise<void>;
}
