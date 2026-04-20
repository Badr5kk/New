import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class OpenShiftDto {
  @IsString()
  storeId: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  openingCash: number;
}

export class CloseShiftDto {
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  closingCash: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
