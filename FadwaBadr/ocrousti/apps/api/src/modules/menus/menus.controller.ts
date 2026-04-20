import { Controller, Get, Post, Patch, Delete, Body, Param } from '@nestjs/common';
import { MenusService } from './menus.service';

@Controller('menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}
  @Get() findAll() { return this.menusService.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.menusService.findOne(id); }
  @Post() create(@Body() body: any) { return this.menusService.create(body); }
  @Patch(':id') update(@Param('id') id: string, @Body() body: any) { return this.menusService.update(id, body); }
  @Delete(':id') remove(@Param('id') id: string) { return this.menusService.delete(id); }
}
