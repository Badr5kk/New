import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ShiftsService } from './shifts.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OpenShiftDto, CloseShiftDto } from './dto/shift.dto';

@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Get()
  getShifts(@Query('storeId') storeId: string) {
    return this.shiftsService.getShifts(storeId);
  }

  @Get('current')
  getActive(@Query('storeId') storeId: string) {
    return this.shiftsService.getActiveShift(storeId);
  }

  @Post('open')
  openShift(
    @Body() dto: OpenShiftDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.shiftsService.openShift(dto.storeId, userId, dto.openingCash);
  }

  @Post(':id/close')
  closeShift(
    @Param('id') id: string,
    @Body() dto: CloseShiftDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.shiftsService.closeShift(id, userId, dto.closingCash);
  }
}
