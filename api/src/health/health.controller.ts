import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Exploitation')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({
    summary: 'Vérifier que l’API répond',
    description:
      'Sonde utilisée par le healthcheck du conteneur. Elle ne touche pas la base : elle atteste que le processus sert des requêtes, pas que la persistance est saine.',
  })
  @ApiOkResponse({ schema: { example: { status: 'ok' } } })
  check(): { status: string } {
    return { status: 'ok' };
  }
}
