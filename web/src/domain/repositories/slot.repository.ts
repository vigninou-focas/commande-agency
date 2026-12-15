import type { Slot } from '../entities/slot';

export interface SlotSearchCriteria {
  from?: Date;
  to?: Date;
  onlyAvailable?: boolean;
}

export abstract class SlotRepository {
  abstract search(criteria: SlotSearchCriteria): Promise<Slot[]>;
}
