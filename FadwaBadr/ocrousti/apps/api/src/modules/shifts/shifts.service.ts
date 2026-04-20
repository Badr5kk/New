import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveShift(storeId: string) {
    return this.prisma.shift.findFirst({
      where: { storeId, status: 'OPEN' },
      include: { openedBy: { select: { name: true, email: true } } },
    });
  }

  async getShifts(storeId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [shifts, total] = await Promise.all([
      this.prisma.shift.findMany({
        where: { storeId },
        orderBy: { openedAt: 'desc' },
        skip,
        take: limit,
        include: {
          openedBy: { select: { name: true } },
          closedBy: { select: { name: true } },
          _count: { select: { orders: true } },
        },
      }),
      this.prisma.shift.count({ where: { storeId } }),
    ]);
    return { shifts, total, page, limit };
  }

  async openShift(storeId: string, openedById: string, openingCash: number) {
    const existing = await this.prisma.shift.findFirst({
      where: { storeId, status: 'OPEN' },
    });
    if (existing) {
      throw new BadRequestException('A shift is already open. Close it before opening a new one.');
    }

    return this.prisma.shift.create({
      data: {
        store: { connect: { id: storeId } },
        openedBy: { connect: { id: openedById } },
        openingCash,
        status: 'OPEN',
      },
      include: { openedBy: { select: { name: true } } },
    });
  }

  async closeShift(shiftId: string, closedById: string, closingCash: number) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
    });
    if (!shift) throw new NotFoundException('Shift not found');
    if (shift.status === 'CLOSED') throw new BadRequestException('Shift already closed');

    // Calculate totals
    const orders = await this.prisma.order.findMany({
      where: { shiftId, status: { in: ['PAID', 'IN_KITCHEN', 'READY', 'DELIVERED'] } },
      include: { payment: { include: { lines: true } } },
    });

    let totalCashSales = new Decimal(0);
    let totalCardSales = new Decimal(0);

    for (const order of orders) {
      for (const line of order.payment?.lines ?? []) {
        if (line.status !== 'CONFIRMED') continue;
        if (line.method === 'CASH') totalCashSales = totalCashSales.add(line.amount);
        else totalCardSales = totalCardSales.add(line.amount);
      }
    }

    const totalSales = totalCashSales.add(totalCardSales);
    const expectedCash = new Decimal(shift.openingCash).add(totalCashSales);
    const cashVariance = new Decimal(closingCash).sub(expectedCash);

    return this.prisma.shift.update({
      where: { id: shiftId },
      data: {
        status: 'CLOSED',
        closedById,
        closedAt: new Date(),
        closingCash,
        cashVariance: cashVariance.toDecimalPlaces(2),
        totalCashSales: totalCashSales.toDecimalPlaces(2),
        totalCardSales: totalCardSales.toDecimalPlaces(2),
        totalSales: totalSales.toDecimalPlaces(2),
        orderCount: orders.length,
      },
    });
  }
}
