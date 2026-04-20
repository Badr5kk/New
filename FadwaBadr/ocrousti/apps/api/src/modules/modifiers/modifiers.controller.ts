import { Controller, Get, Post, Patch, Delete, Body, Param } from '@nestjs/common';
import { ModifiersService } from './modifiers.service';

@Controller('modifiers')
export class ModifiersController {
  constructor(private readonly modifiersService: ModifiersService) {}
  @Get('groups') getGroups() { return this.modifiersService.getGroups(); }
  @Post('groups') createGroup(@Body() body: any) { return this.modifiersService.createGroup(body); }
  @Patch('groups/:id') updateGroup(@Param('id') id: string, @Body() body: any) { return this.modifiersService.updateGroup(id, body); }
  @Delete('groups/:id') deleteGroup(@Param('id') id: string) { return this.modifiersService.deleteGroup(id); }
  @Post('groups/:id/options') addOption(@Param('id') id: string, @Body() body: any) { return this.modifiersService.addOption(id, body); }
  @Patch('groups/:gid/options/:id') updateOption(@Param('id') id: string, @Body() body: any) { return this.modifiersService.updateOption(id, body); }
  @Delete('groups/:gid/options/:id') deleteOption(@Param('id') id: string) { return this.modifiersService.deleteOption(id); }
}
