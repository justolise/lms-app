import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export const INVITABLE_ROLES = [
  'ADMIN',
  'LIBRARIAN',
  'TEACHER',
  'MEMBER',
  'PARENT',
] as const;

export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export class CreateInvitationDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName!: string;

  @IsIn(INVITABLE_ROLES)
  role!: InvitableRole;
}

export class ValidateInvitationQueryDto {
  @IsUUID()
  tenant!: string;

  @IsString()
  @MinLength(16)
  token!: string;
}

export class AcceptInvitationDto {
  @IsUUID()
  tenantId!: string;

  @IsString()
  @MinLength(16)
  token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;
}
