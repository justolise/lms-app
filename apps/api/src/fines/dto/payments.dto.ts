import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export const MANUAL_PAYMENT_METHODS = [
  'MANUAL_CASH',
  'MANUAL_BANK',
  'MANUAL_CARD',
] as const;

export type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

export class RecordManualPaymentDto {
  @IsUUID()
  userId!: string;

  @IsInt()
  @Min(1)
  amountMinorUnits!: number;

  @IsIn(MANUAL_PAYMENT_METHODS)
  method!: ManualPaymentMethod;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class InitiateMpesaStkDto {
  @IsUUID()
  userId!: string;

  @IsString()
  @MaxLength(20)
  phoneNumber!: string;

  @IsInt()
  @Min(100)
  amountMinorUnits!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
