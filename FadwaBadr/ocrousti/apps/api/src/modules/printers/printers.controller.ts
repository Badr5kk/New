import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { PrintersService } from './printers.service';

@Controller('printers')
export class PrintersController {
  constructor(private readonly printersService: PrintersService) {}

  @Get()
  getPrinters(@Query('storeId') storeId: string) {
    return this.printersService.getPrinters(storeId);
  }

  @Post()
  createPrinter(@Body() data: any) {
    return this.printersService.createPrinter(data);
  }

  @Patch(':id')
  updatePrinter(@Param('id') id: string, @Body() data: any) {
    return this.printersService.updatePrinter(id, data);
  }

  @Delete(':id')
  deletePrinter(@Param('id') id: string) {
    return this.printersService.deletePrinter(id);
  }

  @Post(':id/test')
  testPrint(@Param('id') id: string) {
    return this.printersService.testPrint(id);
  }
}
