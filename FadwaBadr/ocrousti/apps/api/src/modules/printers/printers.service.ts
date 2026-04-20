import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PrintersService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('print-jobs') private readonly printQueue: Queue,
  ) {}

  async getPrinters(storeId: string) {
    return this.prisma.printer.findMany({ where: { storeId } });
  }

  async createPrinter(data: any) {
    return this.prisma.printer.create({ data });
  }

  async updatePrinter(id: string, data: any) {
    return this.prisma.printer.update({ where: { id }, data });
  }

  async deletePrinter(id: string) {
    return this.prisma.printer.update({ where: { id }, data: { isActive: false } });
  }

  async testPrint(printerId: string) {
    const printer = await this.prisma.printer.findUnique({ where: { id: printerId } });
    if (!printer) throw new NotFoundException('Printer not found');

    const printJob = await this.prisma.printJob.create({
      data: {
        printerId,
        type: 'TEST',
        status: 'PENDING',
        payload: {
          title: "O'Crousti - Test de Impresora",
          timestamp: new Date().toISOString(),
          printerName: printer.name,
        },
      },
    });

    await this.printQueue.add('print-test', { printJobId: printJob.id });
    return { success: true, message: `Test page sent to ${printer.name}` };
  }

  async reprintOrder(orderId: string, type: 'RECEIPT' | 'KITCHEN', station?: string) {
    // Find the original print job for dedup reference
    const originalJob = await this.prisma.printJob.findFirst({
      where: { orderId, type: type === 'RECEIPT' ? 'RECEIPT' : 'KITCHEN', status: 'DELIVERED' },
      include: { printer: true },
    });
    if (!originalJob) throw new NotFoundException('Original print job not found for reprint');

    const payload = { ...(originalJob.payload as object), isReprint: true };
    const reprintJob = await this.prisma.printJob.create({
      data: {
        printerId: originalJob.printerId,
        orderId,
        type: 'REPRINT',
        status: 'PENDING',
        payload,
      },
    });

    await this.printQueue.add('print-reprint', { printJobId: reprintJob.id }, { priority: 3 });
    return { success: true, message: 'Reprint queued' };
  }
}
