import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ModifiersService {
  constructor(private readonly prisma: PrismaService) {}

  getGroups() {
    return this.prisma.modifierGroup.findMany({ include: { options: { orderBy: { displayOrder: 'asc' } } }, orderBy: { displayOrder: 'asc' } });
  }
  createGroup(data: any) { return this.prisma.modifierGroup.create({ data }); }
  updateGroup(id: string, data: any) { return this.prisma.modifierGroup.update({ where: { id }, data }); }
  deleteGroup(id: string) { return this.prisma.modifierGroup.update({ where: { id }, data: { isActive: false } }); }
  addOption(groupId: string, data: any) { return this.prisma.modifierOption.create({ data: { ...data, modifierGroupId: groupId } }); }
  updateOption(id: string, data: any) { return this.prisma.modifierOption.update({ where: { id }, data }); }
  deleteOption(id: string) { return this.prisma.modifierOption.update({ where: { id }, data: { isActive: false } }); }
}
