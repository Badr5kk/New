import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() { return this.prisma.store.findMany(); }
  findOne(id: string) { return this.prisma.store.findUnique({ where: { id } }); }
  create(data: any) { return this.prisma.store.create({ data }); }
  update(id: string, data: any) { return this.prisma.store.update({ where: { id }, data }); }
}
