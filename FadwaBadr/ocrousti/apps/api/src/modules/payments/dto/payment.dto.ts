import { IsString, IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

export class InitiatePaymentDto {
  @IsEnum(PaymentMethod) method: PaymentMethod;
  @IsNumber() @Min(0.01) @Type(() => Number) amount: number;
}

export class ConfirmPaymentDto {
  @IsString() paymentLineId: string;
  @IsOptional() @IsString() reference?: string;
}

export class AddPaymentLineDto {
  @IsEnum(PaymentMethod) method: PaymentMethod;
  @IsNumber() @Min(0.01) @Type(() => Number) amount: number;
}

export class ManualValidateDto {
  @IsString() paymentLineId: string;
  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsString() notes?: string;
}

export class DeclinePaymentDto {
  @IsString() paymentLineId: string;
  @IsOptional() @IsString() reason?: string;
}
