import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const GUARDIAN_RELATIONSHIPS = ['PARENT', 'GUARDIAN'] as const;
export type GuardianRelationshipType = (typeof GUARDIAN_RELATIONSHIPS)[number];

export const CONSENT_SCOPES = [
  'BORROWING_AND_HISTORY',
  'MEMBERSHIP_ONLY',
] as const;
export type ConsentScope = (typeof CONSENT_SCOPES)[number];

export class LinkGuardianDto {
  @IsUUID()
  guardianUserId!: string;

  @IsUUID()
  minorUserId!: string;

  @IsOptional()
  @IsIn(GUARDIAN_RELATIONSHIPS)
  relationship?: GuardianRelationshipType;

  @IsOptional()
  @IsIn(CONSENT_SCOPES)
  consentScope?: ConsentScope;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  evidenceNotes?: string;
}
