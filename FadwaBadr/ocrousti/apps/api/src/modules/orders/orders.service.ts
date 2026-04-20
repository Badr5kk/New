import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto, UpdateOrderStatusDto, RefundOrderDto } from './dto/create-order.dto';
import { OrderStatus, KitchenStation, Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

type ResolvedModifier = { modifierOptionId: string; name: string; priceModifier: Decimal };
type ResolvedLine = {
  productId: string | null;
  variantId: string | undefined | null;
  comboId: string | null;
  productName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: Decimal;
  lineTotal: Decimal;
  notes: string | undefined;
  kitchenStation: KitchenStation;
  modifiers: ResolvedModifier[];
};

const TAX_RATE = new Decimal('0.10');

// Valid state machine transitions
const VALID_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PENDING]:              [OrderStatus.AWAITING_VALIDATION, OrderStatus.PAID, OrderStatus.CANCELLED],
  [OrderStatus.AWAITING_VALIDATION]:  [OrderStatus.PAID, OrderStatus.CANCELLED],
  [OrderStatus.PAID]:                 [OrderStatus.IN_KITCHEN],
  [OrderStatus.IN_KITCHEN]:           [OrderStatus.READY],
  [OrderStatus.READY]:                [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]:            [OrderStatus.REFUNDED, OrderStatus.PARTIALLY_REFUNDED],
};

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createOrder(dto: CreateOrderDto, cashierId?: string): Promise<any> {
    // 1. Verify active shift exists
    const activeShift = await this.prisma.shift.findFirst({
      where: { storeId: dto.storeId, status: 'OPEN' },
    });
    if (!activeShift) {
      throw new BadRequestException('No active shift. Please open a shift before creating orders.');
    }

    // 2. Resolve product/variant/combo prices for each line
    const resolvedLines = await this.resolveOrderLines(dto.lines);

    // 3. Calculate totals
    const total = resolvedLines.reduce((sum, l) => sum.add(l.lineTotal), new Decimal(0));
    const subtotal = total.div(new Decimal(1).add(TAX_RATE));
    const taxAmount = total.sub(subtotal);

    // 4. Generate order number (per-shift counter)
    const orderNumber = await this.generateOrderNumber(dto.storeId, activeShift.id);

    // 5. Create order in DB
    const order = await this.prisma.order.create({
      data: {
        storeId: dto.storeId,
        terminalId: dto.terminalId,
        kioskTerminalId: dto.kioskTerminalId,
        cashierId,
        shiftId: activeShift.id,
        orderNumber,
        status: OrderStatus.PENDING,
        channel: dto.channel,
        serviceType: dto.serviceType,
        language: dto.language ?? 'es',
        notes: dto.notes,
        subtotal: subtotal.toDecimalPlaces(2),
        taxAmount: taxAmount.toDecimalPlaces(2),
        total: total.toDecimalPlaces(2),
        taxRate: TAX_RATE,
        orderLines: {
          create: resolvedLines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            comboId: line.comboId,
            productName: line.productName,
            variantName: line.variantName,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineTotal: line.lineTotal,
            notes: line.notes,
            kitchenStation: line.kitchenStation,
            modifiers: {
              create: line.modifiers.map((m) => ({
                modifierOptionId: m.modifierOptionId,
                name: m.name,
                priceModifier: m.priceModifier,
              })),
            },
          })),
        },
        payment: {
          create: {
            status: 'PENDING',
            totalAmount: total.toDecimalPlaces(2),
            paidAmount: 0,
          },
        },
      },
      include: {
        orderLines: { include: { modifiers: true } },
        payment: true,
      },
    });

    this.logger.log(`Order created: #${orderNumber} (${order.id})`);
    return order;
  }

  async getOrders(filters: {
    storeId?: string;
    status?: OrderStatus;
    channel?: string;
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
  }) {
    const { page = 1, limit = 20, ...where } = filters;
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          ...(where.storeId && { storeId: where.storeId }),
          ...(where.status && { status: where.status }),
          ...(where.from && { createdAt: { gte: where.from } }),
          ...(where.to && { createdAt: { lte: where.to } }),
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          orderLines: true,
          payment: { include: { lines: true } },
          cashier: { select: { name: true } },
        },
      }),
      this.prisma.order.count({ where: { ...(where.storeId && { storeId: where.storeId }) } }),
    ]);

    return { orders, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async getOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        orderLines: { include: { modifiers: true, product: true } },
        payment: { include: { lines: true } },
        receipt: true,
        kitchenTickets: { include: { lines: true } },
        cashier: { select: { name: true, email: true } },
      },
    });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  async getPendingValidation(storeId: string) {
    return this.prisma.order.findMany({
      where: { storeId, status: OrderStatus.AWAITING_VALIDATION },
      orderBy: { createdAt: 'asc' },
      include: { orderLines: true, payment: true },
    });
  }

  async transition(orderId: string, toStatus: OrderStatus, actorId?: string): Promise<any> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);

    const allowed = VALID_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(toStatus)) {
      throw new BadRequestException(
        `Cannot transition order from ${order.status} to ${toStatus}`,
      );
    }

    const now = new Date();
    const timestamps: Record<string, Date> = {};
    if (toStatus === OrderStatus.PAID)         timestamps.paidAt = now;
    if (toStatus === OrderStatus.IN_KITCHEN)   timestamps.kitchenAt = now;
    if (toStatus === OrderStatus.READY)        timestamps.readyAt = now;
    if (toStatus === OrderStatus.DELIVERED)    timestamps.deliveredAt = now;
    if (toStatus === OrderStatus.CANCELLED)    timestamps.cancelledAt = now;

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: toStatus, ...timestamps },
    });
  }

  async cancelOrder(id: string, reason: string, actorId: string) {
    return this.transition(id, OrderStatus.CANCELLED, actorId);
  }

  // ─── Private helpers ─────────────────────────────────────────────────────

  private async resolveOrderLines(lines: CreateOrderDto['lines']): Promise<ResolvedLine[]> {
    const resolved: ResolvedLine[] = [];

    for (const line of lines) {
      if (line.productId) {
        const product = await this.prisma.product.findUnique({
          where: { id: line.productId },
          include: { taxClass: true },
        });
        if (!product) throw new NotFoundException(`Product ${line.productId} not found`);

        let unitPrice = new Decimal(product.basePrice);

        if (line.variantId) {
          const variant = await this.prisma.productVariant.findUnique({
            where: { id: line.variantId },
          });
          if (!variant) throw new NotFoundException(`Variant ${line.variantId} not found`);
          unitPrice = variant.absolutePrice ?? unitPrice.add(variant.priceModifier);
        }

        // Resolve modifiers
        const resolvedModifiers: ResolvedModifier[] = [];
        for (const mod of line.modifiers ?? []) {
          const option = await this.prisma.modifierOption.findUnique({
            where: { id: mod.modifierOptionId },
          });
          if (!option) throw new NotFoundException(`Modifier option ${mod.modifierOptionId} not found`);
          unitPrice = unitPrice.add(option.priceModifier);
          resolvedModifiers.push({
            modifierOptionId: option.id,
            name: option.nameEs,
            priceModifier: option.priceModifier,
          });
        }

        resolved.push({
          productId: product.id,
          variantId: line.variantId,
          comboId: null,
          productName: product.nameEs,
          variantName: null,
          quantity: line.quantity,
          unitPrice: unitPrice.toDecimalPlaces(2),
          lineTotal: unitPrice.mul(line.quantity).toDecimalPlaces(2),
          notes: line.notes,
          kitchenStation: product.kitchenStation,
          modifiers: resolvedModifiers,
        });
      } else if (line.comboId) {
        const combo = await this.prisma.combo.findUnique({ where: { id: line.comboId } });
        if (!combo) throw new NotFoundException(`Combo ${line.comboId} not found`);

        const unitPrice = new Decimal(combo.price);
        resolved.push({
          productId: null,
          variantId: null,
          comboId: combo.id,
          productName: combo.nameEs,
          variantName: null,
          quantity: line.quantity,
          unitPrice: unitPrice.toDecimalPlaces(2),
          lineTotal: unitPrice.mul(line.quantity).toDecimalPlaces(2),
          notes: line.notes,
          kitchenStation: KitchenStation.HOT_KITCHEN,
          modifiers: [],
        });
      }
    }

    return resolved;
  }

  private async generateOrderNumber(storeId: string, shiftId: string): Promise<string> {
    // Count orders in current shift and pad
    const count = await this.prisma.order.count({ where: { shiftId } });
    return String(count + 1).padStart(3, '0');
  }
}
