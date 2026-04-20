import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { OrdersModule } from '../orders/orders.module';
import { KitchenModule } from '../kitchen/kitchen.module';
import { ReceiptsModule } from '../receipts/receipts.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'print-jobs' }),
    OrdersModule,
    KitchenModule,
    ReceiptsModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
