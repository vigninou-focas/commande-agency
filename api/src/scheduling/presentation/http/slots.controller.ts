import { Controller, Get, Query } from '@nestjs/common';
import { ListSlots } from '../../application/use-cases/list-slots.use-case.js';
import type { SlotView } from '../../application/views/slot.view.js';
import { ListSlotsQueryDto } from './dto/list-slots.query-dto.js';

@Controller('slots')
export class SlotsController {
  constructor(private readonly listSlots: ListSlots) {}

  @Get()
  list(@Query() query: ListSlotsQueryDto): Promise<SlotView[]> {
    return this.listSlots.execute({
      from: query.from === undefined ? undefined : new Date(query.from),
      to: query.to === undefined ? undefined : new Date(query.to),
      onlyAvailable: query.onlyAvailable,
    });
  }
}
