import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.combo.findMany({
      include: { comboItems: { include: { options: { include: { product: true } } } } },
      orderBy: { displayOrder: 'asc' },
    });
  }

  async findOne(id: string) {
    const combo = await this.prisma.combo.findUnique({
      where: { id },
      include: { comboItems: { include: { options: { include: { product: true } } } } },
    });
    if (!combo) throw new NotFoundException('Combo not found');
    return combo;
  }

  create(data: any) { return this.prisma.combo.create({ data }); }
  update(id: string, data: any) { return this.prisma.combo.update({ where: { id }, data }); }
  delete(id: string) { return this.prisma.combo.update({ where: { id }, data: { isActive: false } }); }
}
