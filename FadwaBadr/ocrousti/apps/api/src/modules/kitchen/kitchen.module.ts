import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { KitchenService } from './kitchen.service';
import { KitchenController } from './kitchen.controller';

@Module({
  imports: [BullModule.registerQueue({ name: 'print-jobs' })],
  controllers: [KitchenController],
  providers: [KitchenService],
  exports: [KitchenService],
})
export class KitchenModule {}
