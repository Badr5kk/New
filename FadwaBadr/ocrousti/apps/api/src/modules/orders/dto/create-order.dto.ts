import {
  IsString, IsOptional, IsEnum, IsArray, ValidateNested,
  IsInt, Min, ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderChannel, ServiceType } from '@prisma/client';

export class CreateOrderLineModifierDto {
  @IsString() modifierOptionId: string;
}

export class CreateOrderLineDto {
  @IsOptional() @IsString() productId?: string;
  @IsOptional() @IsString() variantId?: string;
  @IsOptional() @IsString() comboId?: string;
  @IsInt() @Min(1) quantity: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true })
  @Type(() => CreateOrderLineModifierDto)
  modifiers?: CreateOrderLineModifierDto[];
  @IsOptional() @IsString() notes?: string;
}

export class CreateOrderDto {
  @IsString() storeId: string;
  @IsOptional() @IsString() terminalId?: string;
  @IsOptional() @IsString() kioskTerminalId?: string;
  @IsEnum(OrderChannel) channel: OrderChannel;
  @IsEnum(ServiceType) serviceType: ServiceType;
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsString() notes?: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true })
  @Type(() => CreateOrderLineDto)
  lines: CreateOrderLineDto[];
}

export class UpdateOrderStatusDto {
  @IsEnum(['READY', 'DELIVERED', 'CANCELLED'])
  status: 'READY' | 'DELIVERED' | 'CANCELLED';
  @IsOptional() @IsString() reason?: string;
}

export class RefundOrderDto {
  @IsEnum(['FULL', 'PARTIAL']) type: 'FULL' | 'PARTIAL';
  @IsOptional() @IsArray()
  lines?: { orderLineId: string; quantity: number }[];
  @IsString() reason: string;
}
