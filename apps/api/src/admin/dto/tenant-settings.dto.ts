import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export class UpdateTenantSettingsDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  defaultReplacementAmount?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsBoolean()
  allowPerTitleReplacementOverride?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  teacherMaxLoans?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  teacherLoanDays?: number;

  @IsOptional()
  @IsBoolean()
  emailNotificationsEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  smsNotificationsEnabled?: boolean;
}

export interface TenantSettingsResponseDto {
  tenantId: string;
  defaultReplacementAmount: number;
  currency: string;
  allowPerTitleReplacementOverride: boolean;
  teacherMaxLoans: number;
  teacherLoanDays: number;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}
