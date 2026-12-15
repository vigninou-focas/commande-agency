import { Slot } from '../../domain/entities/slot';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../domain/repositories/slot.repository';
import { SlotDto } from './dto';
import { HttpClient } from './http-client';
import { toSlot } from './slot.mapper';

export class ApiSlotRepository extends SlotRepository {
  constructor(private readonly http: HttpClient) {
    super();
  }

  async search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    const dtos = await this.http.get<SlotDto[]>('/slots', {
      from: criteria.from?.toISOString(),
      to: criteria.to?.toISOString(),
      onlyAvailable: criteria.onlyAvailable === true ? 'true' : undefined,
    });

    return dtos.map(toSlot);
  }
}
