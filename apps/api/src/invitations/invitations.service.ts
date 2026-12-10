import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import type { HashOptions } from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { IdentityLookupService } from '../auth/identity/identity-lookup.service.js';
import { IdentityService } from '../auth/identity/identity.service.js';
import { DatabaseService } from '../database/database.service.js';
import {
  auditLogs,
  invitations,
  tenants,
  users,
} from '../database/schema.js';
import { EmailDeliveryService } from '../notifications/email-delivery.service.js';
import type { InvitableRole } from './dto/invitations.dto.js';

const DEFAULT_INVITE_TTL_HOURS = 48;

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

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly identityService: IdentityService,
    private readonly identityLookupService: IdentityLookupService,
    private readonly emailDeliveryService: EmailDeliveryService,
  ) {}

  hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  /**
   * Enforces role hierarchy when staff invite others within a library.
   * - ADMIN may invite LIBRARIAN, TEACHER, MEMBER, PARENT
   * - LIBRARIAN may invite MEMBER, PARENT
   */
  assertStaffCanInvite(actorRole: string, targetRole: InvitableRole): void {
    if (actorRole === 'ADMIN') {
      if (targetRole === 'ADMIN') {
        throw new ForbiddenException(
          'Tenant administrators cannot invite another ADMIN through this endpoint',
        );
      }
      return;
    }

    if (actorRole === 'LIBRARIAN') {
      if (targetRole !== 'MEMBER' && targetRole !== 'PARENT') {
        throw new ForbiddenException(
          'Librarians can only invite MEMBER or PARENT accounts',
        );
      }
      return;
    }

    throw new ForbiddenException('You are not authorized to send invitations');
  }

  async createInvitation(
    input: CreateInvitationInput,
  ): Promise<CreatedInvitationResult> {
    const [tenant] = await this.database.db
      .select({
        id: tenants.id,
        name: tenants.name,
        slug: tenants.slug,
        status: tenants.status,
      })
      .from(tenants)
      .where(eq(tenants.id, input.tenantId))
      .limit(1);

    if (!tenant) {
      throw new NotFoundException(`Tenant with id "${input.tenantId}" not found`);
    }

    if (tenant.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Cannot send invitations for a suspended library',
      );
    }

    const normalizedEmail = this.identityService.normalizeEmail(input.email);
    const trimmedName = input.fullName.trim();
    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);
    const ttlHours = input.expiresInHours ?? DEFAULT_INVITE_TTL_HOURS;
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    const created = await this.database.withTenant(
      input.tenantId,
      async (tx) => {
        const existing = await this.identityLookupService.findIdentity(
          'EMAIL',
          normalizedEmail,
        );
        if (existing.some((cand) => cand.tenantId === input.tenantId)) {
          throw new ConflictException(
            `A user with email "${input.email}" already exists in this library.`,
          );
        }

        // Revoke any previous pending invitations for this email in the same tenant
        await tx
          .update(invitations)
          .set({ revokedAt: new Date() })
          .where(
            and(
              eq(invitations.tenantId, input.tenantId),
              eq(invitations.email, normalizedEmail),
              isNull(invitations.acceptedAt),
              isNull(invitations.revokedAt),
            ),
          );

        const [row] = await tx
          .insert(invitations)
          .values({
            tenantId: input.tenantId,
            email: normalizedEmail,
            fullName: trimmedName,
            role: input.role,
            tokenHash,
            expiresAt,
            invitedByUserId: input.invitedByUserId ?? null,
            invitedByPlatformUserId: input.invitedByPlatformUserId ?? null,
          })
          .returning();

        await tx.insert(auditLogs).values({
          tenantId: input.tenantId,
          actorId: input.invitedByUserId ?? null,
          action: 'INVITATION_CREATED',
          entityType: 'INVITATION',
          entityId: row.id,
          metadata: {
            email: normalizedEmail,
            role: input.role,
            invitedByPlatformUserId: input.invitedByPlatformUserId ?? null,
            expiresAt: expiresAt.toISOString(),
          },
        });

        return row;
      },
    );

    const frontendBase = (
      process.env.FRONTEND_URL || 'http://localhost:3001'
    ).replace(/\/+$/, '');
    const inviteUrl = `${frontendBase}/accept-invite?tenant=${encodeURIComponent(
      input.tenantId,
    )}&token=${encodeURIComponent(rawToken)}`;

    let emailSent = false;
    try {
      await this.emailDeliveryService.sendEmail(
        normalizedEmail,
        `Invitation to join ${tenant.name} on ComPlace`,
        [
          `Hello ${trimmedName},`,
          '',
          `You have been invited to join ${tenant.name} on ComPlace as ${input.role}.`,
          '',
          'Use this single-use link to activate your account and set your password:',
          inviteUrl,
          '',
          `This invitation expires in ${ttlHours} hours.`,
          'If you did not expect this invitation, you can safely ignore this email.',
        ].join('\n'),
      );
      emailSent = true;
    } catch (err) {
      this.logger.warn(
        `Failed to send invitation email to ${normalizedEmail}: ${(err as Error).message}`,
      );
    }

    return {
      invitationId: created.id,
      tenantId: input.tenantId,
      email: normalizedEmail,
      fullName: trimmedName,
      role: input.role,
      expiresAt: expiresAt.toISOString(),
      emailSent,
    };
  }

  async validateInvitation(
    tenantId: string,
    rawToken: string,
  ): Promise<ValidatedInvitationResult> {
    const [tenant] = await this.database.db
      .select({
        id: tenants.id,
        name: tenants.name,
        slug: tenants.slug,
        status: tenants.status,
      })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant || tenant.status !== 'ACTIVE') {
      throw new NotFoundException('Invitation is invalid or library is inactive');
    }

    const tokenHash = this.hashToken(rawToken);

    const invite = await this.database.withTenant(tenantId, async (tx) => {
      const [row] = await tx
        .select()
        .from(invitations)
        .where(
          and(
            eq(invitations.tenantId, tenantId),
            eq(invitations.tokenHash, tokenHash),
          ),
        )
        .limit(1);
      return row;
    });

    if (!invite) {
      throw new NotFoundException('Invitation not found');
    }

    if (invite.acceptedAt) {
      throw new GoneException('This invitation has already been accepted');
    }

    if (invite.revokedAt) {
      throw new GoneException('This invitation has been revoked');
    }

    if (invite.expiresAt.getTime() <= Date.now()) {
      throw new GoneException('This invitation has expired');
    }

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      tenantSlug: tenant.slug,
      email: invite.email,
      fullName: invite.fullName,
      role: invite.role as InvitableRole,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async acceptInvitation(input: {
    tenantId: string;
    token: string;
    password: string;
    phone?: string;
  }): Promise<AcceptedInvitationResult> {
    const [tenant] = await this.database.db
      .select({
        id: tenants.id,
        name: tenants.name,
        slug: tenants.slug,
        status: tenants.status,
      })
      .from(tenants)
      .where(eq(tenants.id, input.tenantId))
      .limit(1);

    if (!tenant || tenant.status !== 'ACTIVE') {
      throw new NotFoundException('Invitation is invalid or library is inactive');
    }

    const tokenHash = this.hashToken(input.token);
    const normalizedPhone = input.phone?.trim()
      ? this.identityService.normalizePhone(input.phone)
      : null;

    const argonOptions: HashOptions =
      process.env.NODE_ENV === 'test'
        ? { type: argon2.argon2id, memoryCost: 1024, timeCost: 1 }
        : { type: argon2.argon2id };

    const passwordHash = await argon2.hash(input.password, argonOptions);

    const { user, invite } = await this.database.withTenant(
      input.tenantId,
      async (tx) => {
        const [inv] = await tx
          .select()
          .from(invitations)
          .where(
            and(
              eq(invitations.tenantId, input.tenantId),
              eq(invitations.tokenHash, tokenHash),
            ),
          )
          .limit(1);

        if (!inv) {
          throw new NotFoundException('Invitation not found');
        }
        if (inv.acceptedAt) {
          throw new GoneException('This invitation has already been accepted');
        }
        if (inv.revokedAt) {
          throw new GoneException('This invitation has been revoked');
        }
        if (inv.expiresAt.getTime() <= Date.now()) {
          throw new GoneException('This invitation has expired');
        }

        const existingEmail = await this.identityLookupService.findIdentity(
          'EMAIL',
          inv.email,
        );
        if (existingEmail.some((c) => c.tenantId === input.tenantId)) {
          throw new ConflictException(
            'An account with this email already exists in this library.',
          );
        }

        if (normalizedPhone) {
          const existingPhone = await this.identityLookupService.findIdentity(
            'PHONE',
            normalizedPhone,
          );
          if (existingPhone.some((c) => c.tenantId === input.tenantId)) {
            throw new ConflictException(
              'An account with this phone number already exists in this library.',
            );
          }
        }

        const now = new Date();
        const [createdUser] = await tx
          .insert(users)
          .values({
            tenantId: input.tenantId,
            fullName: inv.fullName,
            email: inv.email,
            phone: normalizedPhone,
            passwordHash,
            role: inv.role,
            status: 'ACTIVE',
            mustChangePassword: false,
            emailVerifiedAt: now,
          })
          .returning();

        await this.identityLookupService.syncIdentityInTransaction(
          tx,
          input.tenantId,
          createdUser.id,
          'EMAIL',
          inv.email,
        );

        if (normalizedPhone) {
          await this.identityLookupService.syncIdentityInTransaction(
            tx,
            input.tenantId,
            createdUser.id,
            'PHONE',
            normalizedPhone,
          );
        }

        await tx
          .update(invitations)
          .set({ acceptedAt: now })
          .where(
            and(
              eq(invitations.id, inv.id),
              eq(invitations.tenantId, input.tenantId),
            ),
          );

        await tx.insert(auditLogs).values({
          tenantId: input.tenantId,
          actorId: createdUser.id,
          action: 'INVITATION_ACCEPTED',
          entityType: 'USER',
          entityId: createdUser.id,
          metadata: {
            invitationId: inv.id,
            email: inv.email,
            role: inv.role,
          },
        });

        return { user: createdUser, invite: inv };
      },
    );

    const frontendBase = (
      process.env.FRONTEND_URL || 'http://localhost:3001'
    ).replace(/\/+$/, '');
    const loginUrl = tenant.slug
      ? `${frontendBase}/libraries/${tenant.slug}/login`
      : `${frontendBase}/login`;

    try {
      await this.emailDeliveryService.sendEmail(
        invite.email,
        `Your ${tenant.name} ComPlace account is active`,
        [
          `Hello ${user.fullName},`,
          '',
          `Your ${invite.role} account for ${tenant.name} is now active.`,
          `Sign in here: ${loginUrl}`,
        ].join('\n'),
      );
    } catch (err) {
      this.logger.warn(
        `Failed to send activation confirmation email to ${invite.email}: ${(err as Error).message}`,
      );
    }

    return {
      userId: user.id,
      tenantId: input.tenantId,
      tenantSlug: tenant.slug,
      email: invite.email,
      fullName: user.fullName,
      role: invite.role as InvitableRole,
    };
  }

  async listInvitations(tenantId: string) {
    return this.database.withTenant(tenantId, (tx) =>
      tx
        .select({
          id: invitations.id,
          email: invitations.email,
          fullName: invitations.fullName,
          role: invitations.role,
          expiresAt: invitations.expiresAt,
          acceptedAt: invitations.acceptedAt,
          revokedAt: invitations.revokedAt,
          createdAt: invitations.createdAt,
        })
        .from(invitations)
        .where(eq(invitations.tenantId, tenantId))
        .orderBy(desc(invitations.createdAt)),
    );
  }

  async revokeInvitation(
    tenantId: string,
    invitationId: string,
    actorId: string,
  ): Promise<{ revoked: true }> {
    return this.database.withTenant(tenantId, async (tx) => {
      const [updated] = await tx
        .update(invitations)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(invitations.id, invitationId),
            eq(invitations.tenantId, tenantId),
            isNull(invitations.acceptedAt),
            isNull(invitations.revokedAt),
          ),
        )
        .returning({ id: invitations.id });

      if (!updated) {
        throw new NotFoundException(
          'Pending invitation not found or already accepted/revoked',
        );
      }

      await tx.insert(auditLogs).values({
        tenantId,
        actorId,
        action: 'INVITATION_REVOKED',
        entityType: 'INVITATION',
        entityId: invitationId,
      });

      return { revoked: true };
    });
  }
}
