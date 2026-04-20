import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import {
  InitiatePaymentDto, ConfirmPaymentDto, AddPaymentLineDto, ManualValidateDto,
} from './dto/payment.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('orders/:orderId/payments')
@UseGuards(RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  getPayment(@Param('orderId') orderId: string) {
    return this.paymentsService.getPayment(orderId);
  }

  @Post('initiate')
  initiatePayment(
    @Param('orderId') orderId: string,
    @Body() dto: InitiatePaymentDto,
  ) {
    return this.paymentsService.initiatePayment(orderId, dto);
  }

  @Post('confirm')
  confirmPayment(
    @Param('orderId') orderId: string,
    @Body() dto: ConfirmPaymentDto,
  ) {
    return this.paymentsService.confirmPayment(orderId, dto);
  }

  @Post('add-line')
  addPaymentLine(
    @Param('orderId') orderId: string,
    @Body() dto: AddPaymentLineDto,
    @CurrentUser('id') cashierId: string,
  ) {
    return this.paymentsService.addPaymentLine(orderId, dto, cashierId);
  }

  @Post('manual-validate')
  manualValidate(
    @Param('orderId') orderId: string,
    @Body() dto: ManualValidateDto,
    @CurrentUser('id') validatedById: string,
  ) {
    return this.paymentsService.manualValidate(orderId, dto, validatedById);
  }
}
