import { Controller, Get, Put, Param, Body, Query } from '@nestjs/common';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}
  @Get() getAll(@Query('storeId') storeId?: string) { return this.settingsService.getAll(storeId); }
  @Get(':key') get(@Param('key') key: string, @Query('storeId') storeId?: string) { return this.settingsService.get(key, storeId); }
  @Put(':key') upsert(@Param('key') key: string, @Body('value') value: string, @Query('storeId') storeId?: string) { return this.settingsService.upsert(key, value, storeId); }
}
