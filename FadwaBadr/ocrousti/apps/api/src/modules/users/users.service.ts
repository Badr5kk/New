import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getUsers(storeId?: string) {
    return this.prisma.user.findMany({
      where: storeId ? { storeId } : {},
      select: { id: true, name: true, email: true, role: true, storeId: true, isActive: true, lastLoginAt: true, createdAt: true },
      orderBy: { name: 'asc' },
    });
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, storeId: true, isActive: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async createUser(data: { email: string; name: string; role: UserRole; storeId?: string; password: string; phone?: string }) {
    const existing = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new ConflictException('Email already in use');
    const { password, ...userData } = data;
    const passwordHash = await bcrypt.hash(password, 12);
    return this.prisma.user.create({
      data: { ...userData, passwordHash },
      select: { id: true, name: true, email: true, role: true, storeId: true },
    });
  }

  async updateUser(id: string, data: any) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
  }

  async deactivateUser(id: string) {
    return this.prisma.user.update({ where: { id }, data: { isActive: false } });
  }
}
