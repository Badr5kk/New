import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  getAll(storeId?: string) {
    return this.prisma.setting.findMany({ where: { storeId: storeId ?? null } });
  }

  async get(key: string, storeId?: string) {
    const setting = await this.prisma.setting.findFirst({ where: { key, storeId: storeId ?? null } });
    return setting;
  }

  upsert(key: string, value: string, storeId?: string) {
    return this.prisma.setting.upsert({
      where: { storeId_key: { storeId: storeId ?? '', key } },
      update: { value },
      create: { key, value, storeId },
    });
  }
}
