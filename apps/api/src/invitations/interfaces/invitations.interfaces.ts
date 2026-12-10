import type { InvitableRole } from '../dto/invitations.dto.js';

export interface CreateInvitationInput {
  tenantId: string;
  email: string;
  fullName: string;
  role: InvitableRole;
  invitedByUserId?: string;
  invitedByPlatformUserId?: string;
  expiresInHours?: number;
}

export interface CreatedInvitationResult {
  invitationId: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: InvitableRole;
  expiresAt: string;
  emailSent: boolean;
}

export interface ValidatedInvitationResult {
  tenantId: string;
  tenantName: string;
  tenantSlug: string | null;
  email: string;
  fullName: string;
  role: InvitableRole;
  expiresAt: string;
}

export interface AcceptedInvitationResult {
  userId: string;
  tenantId: string;
  tenantSlug: string | null;
  email: string;
  fullName: string;
  role: InvitableRole;
}
