import type {
  ConsentScope,
  GuardianRelationshipType,
} from '../dto/guardians.dto.js';

export interface LinkedMinorSummary {
  relationshipId: string;
  minorUserId: string;
  fullName: string;
  email: string | null;
  relationship: GuardianRelationshipType;
  consentScope: ConsentScope | null;
  verifiedAt: string | null;
}

export interface MinorLoanRecord {
  loanId: string;
  title: string;
  barcode: string;
  status: string;
  checkedOutAt: Date;
  dueAt: Date;
  returnedAt: Date | null;
  fineMinorUnits: number | null;
}
