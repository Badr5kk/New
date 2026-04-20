import {
  Injectable, NotFoundException, BadRequestException, Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { OrdersGateway } from '../orders/orders.gateway';
import { KitchenService } from '../kitchen/kitchen.service';
import { ReceiptsService } from '../receipts/receipts.service';
import {
  InitiatePaymentDto, ConfirmPaymentDto, AddPaymentLineDto,
  ManualValidateDto,
} from './dto/payment.dto';
import { KitchenStation, OrderStatus, PaymentLineStatus, PaymentMethod } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
    private readonly ordersGateway: OrdersGateway,
    private readonly kitchenService: KitchenService,
    private readonly receiptsService: ReceiptsService,
    @InjectQueue('print-jobs') private readonly printQueue: Queue,
  ) {}

  async initiatePayment(orderId: string, dto: InitiatePaymentDto) {
    const order = await this.getOrderOrThrow(orderId);

    if (!([OrderStatus.PENDING, OrderStatus.AWAITING_VALIDATION] as OrderStatus[]).includes(order.status)) {
      throw new BadRequestException(`Order ${order.status} cannot accept payment`);
    }

    const payment = await this.getPaymentOrThrow(orderId);

    // Create payment line
    const paymentLine = await this.prisma.paymentLine.create({
      data: {
        paymentId: payment.id,
        method: dto.method,
        amount: dto.amount,
        status: dto.method === PaymentMethod.CARD_MANUAL ? 'PENDING' : 'PROCESSING',
      },
    });

    // For CARD_MANUAL: transition order to AWAITING_VALIDATION
    if (dto.method === PaymentMethod.CARD_MANUAL) {
      await this.ordersService.transition(orderId, OrderStatus.AWAITING_VALIDATION);
      this.ordersGateway.emitOrderStatusChanged(order.storeId, {
        id: orderId,
        orderNumber: order.orderNumber,
        status: OrderStatus.AWAITING_VALIDATION,
      });

      return {
        paymentId: payment.id,
        paymentLineId: paymentLine.id,
        status: 'PENDING',
        orderStatus: OrderStatus.AWAITING_VALIDATION,
        orderNumber: order.orderNumber,
        message: 'Dirígete a caja para validar el pago',
      };
    }

    return {
      paymentId: payment.id,
      paymentLineId: paymentLine.id,
      status: 'PROCESSING',
      amount: dto.amount,
      method: dto.method,
    };
  }

  async confirmPayment(orderId: string, dto: ConfirmPaymentDto) {
    const payment = await this.getPaymentOrThrow(orderId);

    const paymentLine = await this.prisma.paymentLine.findFirst({
      where: { id: dto.paymentLineId, paymentId: payment.id },
    });
    if (!paymentLine) throw new NotFoundException('Payment line not found');

    await this.prisma.paymentLine.update({
      where: { id: paymentLine.id },
      data: {
        status: 'CONFIRMED',
        reference: dto.reference,
      },
    });

    return this.checkAndCompletePayment(payment.id, orderId);
  }

  async addPaymentLine(orderId: string, dto: AddPaymentLineDto, cashierId?: string) {
    const order = await this.getOrderOrThrow(orderId);
    const payment = await this.getPaymentOrThrow(orderId);

    const paymentLine = await this.prisma.paymentLine.create({
      data: {
        paymentId: payment.id,
        method: dto.method,
        amount: dto.amount,
        // CASH is auto-confirmed; CARD needs a separate confirm call
        status: dto.method === PaymentMethod.CASH ? 'CONFIRMED' : 'PENDING',
      },
    });

    if (dto.method === PaymentMethod.CASH) {
      return this.checkAndCompletePayment(payment.id, orderId);
    }

    const updatedPayment = await this.getPaymentOrThrow(orderId);
    return {
      paymentLineId: paymentLine.id,
      paidAmount: updatedPayment.paidAmount,
      remainingAmount: new Decimal(updatedPayment.totalAmount)
        .sub(updatedPayment.paidAmount)
        .toNumber(),
      paymentStatus: updatedPayment.status,
    };
  }

  async manualValidate(orderId: string, dto: ManualValidateDto, validatedById: string) {
    const payment = await this.getPaymentOrThrow(orderId);

    const paymentLine = await this.prisma.paymentLine.findFirst({
      where: { id: dto.paymentLineId, paymentId: payment.id },
    });
    if (!paymentLine) throw new NotFoundException('Payment line not found');

    await this.prisma.paymentLine.update({
      where: { id: paymentLine.id },
      data: {
        status: 'CONFIRMED',
        reference: dto.reference,
        validatedById,
        notes: dto.notes,
      },
    });

    this.logger.log(`Payment manually validated for order ${orderId} by ${validatedById}`);

    return this.checkAndCompletePayment(payment.id, orderId);
  }

  async getPayment(orderId: string) {
    return this.getPaymentOrThrow(orderId);
  }

  // ─── Core: check if payment is complete ─────────────────────────────────

  private async checkAndCompletePayment(paymentId: string, orderId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { lines: true, order: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    const confirmedTotal = payment.lines
      .filter((l) => l.status === PaymentLineStatus.CONFIRMED)
      .reduce((sum, l) => sum.add(l.amount), new Decimal(0));

    const totalAmount = new Decimal(payment.totalAmount);

    if (confirmedTotal.gte(totalAmount)) {
      // PAID: mark payment complete
      const changeGiven = confirmedTotal.sub(totalAmount);
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'PAID',
          paidAmount: confirmedTotal.toDecimalPlaces(2),
          changeGiven: changeGiven.toDecimalPlaces(2),
          confirmedAt: new Date(),
        },
      });

      await this.ordersService.transition(orderId, OrderStatus.PAID);

      this.ordersGateway.emitOrderStatusChanged(payment.order.storeId, {
        id: orderId,
        orderNumber: payment.order.orderNumber,
        status: OrderStatus.PAID,
      });

      // Fire-and-forget: receipt + kitchen (failures logged, never surface to cashier)
      this.postPaymentFlow(orderId, payment.order.storeId, payment.order.orderNumber).catch(
        (err) => this.logger.error(`Post-payment flow failed for order ${orderId}: ${err?.message}`),
      );

      return {
        paymentStatus: 'PAID',
        orderStatus: OrderStatus.PAID,
        paidAmount: confirmedTotal.toNumber(),
        changeGiven: changeGiven.toNumber(),
        orderNumber: payment.order.orderNumber,
        message: '¡Pedido confirmado!',
      };
    }

    // Partially paid
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'PARTIALLY_PAID',
        paidAmount: confirmedTotal.toDecimalPlaces(2),
      },
    });

    return {
      paymentStatus: 'PARTIALLY_PAID',
      paidAmount: confirmedTotal.toNumber(),
      remainingAmount: totalAmount.sub(confirmedTotal).toNumber(),
    };
  }

  // ─── Post-payment orchestration ──────────────────────────────────────────

  private async postPaymentFlow(orderId: string, storeId: string, orderNumber: string) {
    // 1. Generate receipt (idempotent)
    const receipt = await this.receiptsService.generate(orderId);

    // 2. Enqueue receipt print job on the cashier/receipt printer (NO_PRINT station)
    const receiptPrinter = await this.prisma.printer.findFirst({
      where: { storeId, station: KitchenStation.NO_PRINT, isDefault: true, isActive: true },
    });

    if (receiptPrinter) {
      const printJob = await this.prisma.printJob.create({
        data: {
          printerId: receiptPrinter.id,
          orderId,
          type: 'RECEIPT',
          status: 'PENDING',
          payload: {
            receiptId: receipt.id,
            receiptNumber: receipt.receiptNumber,
            orderNumber,
            storeName: receipt.storeName,
            storeAddress: receipt.storeAddress,
            storeTaxId: receipt.storeTaxId,
            subtotal: receipt.subtotal,
            taxAmount: receipt.taxAmount,
            total: receipt.total,
            taxRate: receipt.taxRate,
            lines: receipt.lines,
            createdAt: new Date().toISOString(),
          },
        },
      });

      await this.printQueue.add('print-receipt', { printJobId: printJob.id }, { priority: 2 });
      this.logger.log(`Receipt ${receipt.receiptNumber} enqueued for printing`);
    } else {
      this.logger.warn(`No receipt printer configured for store ${storeId}`);
    }

    // 3. Dispatch kitchen (creates tickets per station, transitions order IN_KITCHEN)
    await this.kitchenService.dispatch(orderId);
  }

  // ─── Private helpers ─────────────────────────────────────────────────────

  private async getOrderOrThrow(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);
    return order;
  }

  private async getPaymentOrThrow(orderId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { orderId },
      include: { lines: true },
    });
    if (!payment) throw new NotFoundException(`Payment for order ${orderId} not found`);
    return payment;
  }
}
