import { Controller, Get, Post, Param } from '@nestjs/common';
import { ReceiptsService } from './receipts.service';

@Controller()
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get('orders/:orderId/receipt')
  getReceipt(@Param('orderId') orderId: string) {
    return this.receiptsService.getReceiptByOrder(orderId);
  }

  @Post('orders/:orderId/receipt/generate')
  generateReceipt(@Param('orderId') orderId: string) {
    return this.receiptsService.generate(orderId);
  }
}
