import { IsString, IsOptional, IsBoolean, IsNumber, IsInt } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateCategoryDto {
  @IsString() name: string;
  @IsString() nameEs: string;
  @IsOptional() @IsString() nameFr?: string;
  @IsOptional() @IsString() nameEn?: string;
  @IsString() slug: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsOptional() @IsInt() displayOrder?: number;
  @IsOptional() @IsBoolean() isKioskVisible?: boolean;
  @IsOptional() @IsBoolean() isPosVisible?: boolean;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
