import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import axios from 'axios';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

@Processor('print-jobs')
export class PrintQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(PrintQueueProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ printJobId: string }>) {
    const { printJobId } = job.data;

    const printJob = await this.prisma.printJob.findUnique({
      where: { id: printJobId },
      include: { printer: true },
    });

    if (!printJob) {
      this.logger.warn(`Print job ${printJobId} not found`);
      return;
    }

    if (printJob.status === 'DELIVERED' || printJob.status === 'CANCELLED') {
      this.logger.log(`Print job ${printJobId} already ${printJob.status}, skipping`);
      return;
    }

    await this.prisma.printJob.update({
      where: { id: printJobId },
      data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } },
    });

    const printServiceUrl = this.config.get<string>('PRINT_SERVICE_URL', 'http://localhost:3100');
    const printServiceSecret = this.config.get<string>('PRINT_SERVICE_SECRET', '');

    try {
      await axios.post(
        `${printServiceUrl}/print`,
        {
          printerId: printJob.printerId,
          printerAddress: printJob.printer.address,
          connectionType: printJob.printer.connectionType,
          paperWidth: printJob.printer.paperWidth,
          type: printJob.type,
          payload: printJob.payload,
        },
        {
          headers: { 'X-Print-Service-Key': printServiceSecret },
          timeout: 15000,
        },
      );

      await this.prisma.printJob.update({
        where: { id: printJobId },
        data: { status: 'DELIVERED', deliveredAt: new Date() },
      });

      // Update kitchen ticket status if applicable
      if (printJob.kitchenTicketId) {
        await this.prisma.kitchenTicket.update({
          where: { id: printJob.kitchenTicketId },
          data: { status: 'PRINTED', printedAt: new Date() },
        });
      }

      this.logger.log(`Print job ${printJobId} delivered successfully`);
    } catch (error: any) {
      const errorMsg = error?.message ?? 'Unknown error';
      this.logger.error(`Print job ${printJobId} failed: ${errorMsg}`);

      const attempts = (printJob.attempts ?? 0) + 1;

      if (attempts >= printJob.maxAttempts) {
        await this.prisma.printJob.update({
          where: { id: printJobId },
          data: { status: 'FAILED', lastError: errorMsg },
        });
        this.logger.error(`Print job ${printJobId} permanently FAILED after ${attempts} attempts`);
      } else {
        await this.prisma.printJob.update({
          where: { id: printJobId },
          data: { status: 'PENDING', lastError: errorMsg },
        });
        throw error; // BullMQ will retry with backoff
      }
    }
  }
}
