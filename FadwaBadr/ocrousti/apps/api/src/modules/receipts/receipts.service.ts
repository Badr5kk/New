import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import dayjs from 'dayjs';

@Injectable()
export class ReceiptsService {
  constructor(private readonly prisma: PrismaService) {}

  async generate(orderId: string): Promise<any> {
    // Idempotent: return existing receipt if already generated
    const existing = await this.prisma.receipt.findUnique({ where: { orderId } });
    if (existing) return existing;

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        store: true,
        orderLines: { include: { modifiers: true } },
        payment: { include: { lines: true } },
      },
    });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);

    const receiptNumber = await this.getNextReceiptNumber(order.storeId, order.store.code);

    const receipt = await this.prisma.receipt.create({
      data: {
        orderId,
        receiptNumber,
        storeId: order.storeId,
        storeName: order.store.name,
        storeAddress: order.store.address,
        storeTaxId: order.store.taxId,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        total: order.total,
        taxRate: order.taxRate,
        lines: {
          create: order.orderLines.map((line) => ({
            description: line.productName + (line.variantName ? ` (${line.variantName})` : ''),
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineTotal: line.lineTotal,
            modifiersSummary: line.modifiers.map((m) => m.name).join(', ') || null,
          })),
        },
      },
      include: { lines: true },
    });

    return receipt;
  }

  async getReceiptByOrder(orderId: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where: { orderId },
      include: { lines: true, order: { include: { payment: { include: { lines: true } } } } },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  // ─── Sequential receipt number with lock ─────────────────────────────────

  private async getNextReceiptNumber(storeId: string, storeCode: string): Promise<string> {
    const yearMonth = dayjs().format('YYYYMM');

    // Use Prisma's atomic update for sequence
    const sequence = await this.prisma.$transaction(async (tx) => {
      // Upsert the sequence record
      await tx.$executeRaw`
        INSERT INTO receipt_sequences (id, store_id, year_month, last_sequence)
        VALUES (gen_random_uuid()::text, ${storeId}, ${yearMonth}, 0)
        ON CONFLICT (store_id, year_month) DO NOTHING
      `;

      const updated = await tx.$executeRaw`
        UPDATE receipt_sequences
        SET last_sequence = last_sequence + 1
        WHERE store_id = ${storeId} AND year_month = ${yearMonth}
      `;

      const result = await tx.receiptSequence.findUnique({
        where: { storeId_yearMonth: { storeId, yearMonth } },
      });

      return result!.lastSequence;
    });

    return `${storeCode}-${yearMonth}-${String(sequence).padStart(5, '0')}`;
  }
}
