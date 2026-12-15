import type { Slot } from '../../domain/entities/slot';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../domain/repositories/slot.repository';
import type { SlotDto } from './dto';
import type { HttpClient } from './http-client';
import { toSlot } from './mappers';

export class ApiSlotRepository extends SlotRepository {
  constructor(private readonly http: HttpClient) {
    super();
  }

  async search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    const slots = await this.http.get<SlotDto[]>('/slots', {
      from: criteria.from?.toISOString(),
      to: criteria.to?.toISOString(),
      onlyAvailable: criteria.onlyAvailable === true ? 'true' : undefined,
    });

    return slots.map(toSlot);
  }
}
