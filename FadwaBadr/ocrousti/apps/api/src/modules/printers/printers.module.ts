import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrintersController } from './printers.controller';
import { PrintersService } from './printers.service';
import { PrintQueueProcessor } from './print-queue.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'print-jobs' })],
  controllers: [PrintersController],
  providers: [PrintersService, PrintQueueProcessor],
  exports: [PrintersService],
})
export class PrintersModule {}
