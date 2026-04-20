import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSalesSummary(storeId: string, from: Date, to: Date) {
    const orders = await this.prisma.order.findMany({
      where: {
        storeId,
        status: { in: ['PAID', 'IN_KITCHEN', 'READY', 'DELIVERED'] },
        createdAt: { gte: from, lte: to },
      },
      include: { payment: { include: { lines: true } } },
    });

    let totalRevenue = new Decimal(0);
    let totalIva = new Decimal(0);
    let cashTotal = new Decimal(0);
    let cardTotal = new Decimal(0);

    for (const order of orders) {
      totalRevenue = totalRevenue.add(order.total);
      totalIva = totalIva.add(order.taxAmount);
      for (const line of order.payment?.lines ?? []) {
        if (line.status !== 'CONFIRMED') continue;
        if (line.method === 'CASH') cashTotal = cashTotal.add(line.amount);
        else cardTotal = cardTotal.add(line.amount);
      }
    }

    return {
      period: { from, to },
      summary: {
        totalRevenue: totalRevenue.toNumber(),
        totalOrders: orders.length,
        averageOrderValue: orders.length ? totalRevenue.div(orders.length).toDecimalPlaces(2).toNumber() : 0,
        totalIva: totalIva.toNumber(),
      },
      byPaymentMethod: {
        CASH: { amount: cashTotal.toNumber() },
        CARD: { amount: cardTotal.toNumber() },
      },
    };
  }

  async getTopProducts(storeId: string, from: Date, to: Date, limit = 10) {
    const lines = await this.prisma.orderLine.findMany({
      where: { order: { storeId, createdAt: { gte: from, lte: to }, status: { in: ['PAID', 'IN_KITCHEN', 'READY', 'DELIVERED'] } } },
    });

    const productMap = new Map<string, { name: string; quantity: number; revenue: Decimal }>();
    for (const line of lines) {
      const existing = productMap.get(line.productName) ?? { name: line.productName, quantity: 0, revenue: new Decimal(0) };
      existing.quantity += line.quantity;
      existing.revenue = existing.revenue.add(line.lineTotal);
      productMap.set(line.productName, existing);
    }

    return Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, limit)
      .map((p) => ({ ...p, revenue: p.revenue.toNumber() }));
  }
}
