import {
  IsString, IsOptional, IsBoolean, IsInt, IsArray,
  IsNumber, IsEnum, Min,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { KitchenStation } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsString() categoryId: string;
  @IsString() taxClassId: string;
  @IsString() name: string;
  @IsString() nameEs: string;
  @IsOptional() @IsString() nameFr?: string;
  @IsOptional() @IsString() nameEn?: string;
  @IsString() slug: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsNumber() @Min(0) @Type(() => Number) basePrice: number;
  @IsOptional() @IsEnum(KitchenStation) kitchenStation?: KitchenStation;
  @IsOptional() @IsInt() displayOrder?: number;
  @IsOptional() @IsBoolean() isKioskVisible?: boolean;
  @IsOptional() @IsBoolean() isPosVisible?: boolean;
  @IsOptional() @IsArray() @IsString({ each: true }) allergens?: string[];
  @IsOptional() @IsInt() calories?: number;
  @IsOptional() @IsString() sku?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) modifierGroupIds?: string[];
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
