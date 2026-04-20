import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { KitchenStation, KitchenTicketStatus } from '@prisma/client';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

const NO_PRINT_STATIONS = [KitchenStation.NO_PRINT];

@Injectable()
export class KitchenService {
  private readonly logger = new Logger(KitchenService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('print-jobs') private readonly printQueue: Queue,
  ) {}

  async dispatch(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderLines: { include: { modifiers: true } },
        shift: true,
      },
    });

    if (!order) {
      this.logger.error(`Order ${orderId} not found for kitchen dispatch`);
      return;
    }

    // Group lines by kitchen station
    const stationMap = new Map<KitchenStation, typeof order.orderLines>();
    for (const line of order.orderLines) {
      if ((NO_PRINT_STATIONS as KitchenStation[]).includes(line.kitchenStation)) continue;
      if (!stationMap.has(line.kitchenStation)) {
        stationMap.set(line.kitchenStation, []);
      }
      stationMap.get(line.kitchenStation)!.push(line);
    }

    if (stationMap.size === 0) {
      this.logger.log(`Order ${orderId}: no kitchen tickets needed (all NO_PRINT)`);
      return;
    }

    // Get ticket number for this shift
    const ticketBase = await this.prisma.kitchenTicket.count({
      where: { shiftId: order.shiftId ?? undefined },
    });

    let ticketOffset = 0;
    for (const [station, lines] of stationMap.entries()) {
      const ticketNumber = ticketBase + ticketOffset + 1;
      ticketOffset++;

      // Find default printer for station
      const printer = await this.prisma.printer.findFirst({
        where: { storeId: order.storeId, station, isDefault: true, isActive: true },
      });

      const ticket = await this.prisma.kitchenTicket.create({
        data: {
          orderId,
          ticketNumber,
          shiftId: order.shiftId,
          station,
          status: KitchenTicketStatus.PENDING,
          lines: {
            create: lines.map((line) => ({
              productName: line.productName + (line.variantName ? ` (${line.variantName})` : ''),
              quantity: line.quantity,
              modifiers: line.modifiers.map((m) => m.name),
              notes: line.notes,
            })),
          },
        },
        include: { lines: true },
      });

      if (printer) {
        // Enqueue print job
        const printJob = await this.prisma.printJob.create({
          data: {
            printerId: printer.id,
            orderId,
            kitchenTicketId: ticket.id,
            type: 'KITCHEN',
            status: 'PENDING',
            payload: {
              orderNumber: order.orderNumber,
              ticketNumber,
              station,
              serviceType: order.serviceType,
              lines: ticket.lines,
              createdAt: new Date().toISOString(),
            },
          },
        });

        await this.printQueue.add('print-kitchen', { printJobId: printJob.id }, {
          priority: 1, // kitchen tickets are highest priority
        });

        this.logger.log(`Kitchen ticket #${ticketNumber} enqueued for station ${station}`);
      } else {
        this.logger.warn(`No printer configured for station ${station} in store ${order.storeId}`);
      }
    }

    // Transition order to IN_KITCHEN
    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'IN_KITCHEN', kitchenAt: new Date() },
    });

    this.logger.log(`Order ${orderId} dispatched to kitchen`);
  }

  async getActiveTickets(station: KitchenStation) {
    return this.prisma.kitchenTicket.findMany({
      where: { station, status: { in: ['PENDING', 'PRINTING', 'PRINTED'] } },
      orderBy: { createdAt: 'asc' },
      include: { lines: true, order: { select: { orderNumber: true, serviceType: true } } },
    });
  }

  async acknowledgeTicket(ticketId: string) {
    return this.prisma.kitchenTicket.update({
      where: { id: ticketId },
      data: { status: KitchenTicketStatus.ACKNOWLEDGED, acknowledgedAt: new Date() },
    });
  }

  async markDone(ticketId: string) {
    return this.prisma.kitchenTicket.update({
      where: { id: ticketId },
      data: { status: KitchenTicketStatus.DONE, doneAt: new Date() },
    });
  }
}
