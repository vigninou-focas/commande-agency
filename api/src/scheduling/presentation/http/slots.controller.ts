import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/presentation/api-error.response.js';
import { ListSlots } from '../../application/use-cases/list-slots.use-case.js';
import type { SlotView } from '../../application/views/slot.view.js';
import { ListSlotsQueryDto } from './dto/list-slots.query-dto.js';
import { SlotResponse } from './dto/slot.response.js';

@ApiTags('Créneaux')
@Controller('slots')
export class SlotsController {
  constructor(private readonly listSlots: ListSlots) {}

  @Get()
  @ApiOperation({
    summary: 'Lister les créneaux',
    description:
      'Renvoie l’agenda trié par ordre chronologique. Chaque créneau porte sa disponibilité, de sorte qu’une seule requête suffit à construire l’écran de réservation.',
  })
  @ApiOkResponse({ type: [SlotResponse] })
  @ApiBadRequestResponse({
    description: 'Un paramètre de requête est mal formé.',
    type: ApiErrorResponse,
  })
  list(@Query() query: ListSlotsQueryDto): Promise<SlotView[]> {
    return this.listSlots.execute({
      from: query.from === undefined ? undefined : new Date(query.from),
      to: query.to === undefined ? undefined : new Date(query.to),
      onlyAvailable: query.onlyAvailable,
    });
  }
}
