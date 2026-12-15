import { Slot } from '../entities/slot';

export interface SlotSearchCriteria {
  /** Borne basse incluse sur l'heure de début. */
  from?: Date;
  /** Borne haute incluse sur l'heure de début. */
  to?: Date;
  onlyAvailable?: boolean;
}

export abstract class SlotRepository {
  abstract search(criteria: SlotSearchCriteria): Promise<Slot[]>;
}
