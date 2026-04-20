import { Controller, Get, Patch, Param, Query } from '@nestjs/common';
import { KitchenService } from './kitchen.service';
import { KitchenStation } from '@prisma/client';

@Controller('kitchen')
export class KitchenController {
  constructor(private readonly kitchenService: KitchenService) {}

  @Get('tickets')
  getActiveTickets(@Query('station') station: KitchenStation) {
    return this.kitchenService.getActiveTickets(station);
  }

  @Patch('tickets/:id/acknowledge')
  acknowledge(@Param('id') id: string) {
    return this.kitchenService.acknowledgeTicket(id);
  }

  @Patch('tickets/:id/done')
  done(@Param('id') id: string) {
    return this.kitchenService.markDone(id);
  }
}
