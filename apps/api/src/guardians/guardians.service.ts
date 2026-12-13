import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import {
  auditLogs,
  catalogueItems,
  consentRecords,
  copies,
  guardianRelationships,
  loans,
  users,
} from '../database/schema.js';
import type {
  ConsentScope,
  GuardianRelationshipType,
  LinkGuardianDto,
} from './dto/guardians.dto.js';
import type {
  LinkedMinorSummary,
  MinorLoanRecord,
} from './interfaces/guardians.interfaces.js';

@Injectable()
export class GuardiansService {
  constructor(private readonly database: DatabaseService) {}

  async linkGuardian(
    tenantId: string,
    actorId: string,
    dto: LinkGuardianDto,
  ) {
    if (dto.guardianUserId === dto.minorUserId) {
      throw new BadRequestException(
        'Guardian and minor must be distinct user accounts',
      );
    }

    const relationship = dto.relationship ?? 'PARENT';
    const consentScope = dto.consentScope ?? 'BORROWING_AND_HISTORY';

    return this.database.withTenant(tenantId, async (tx) => {
      const [guardian] = await tx
        .select({ id: users.id, role: users.role, fullName: users.fullName })
        .from(users)
        .where(
          and(eq(users.tenantId, tenantId), eq(users.id, dto.guardianUserId)),
        )
        .limit(1);

      if (!guardian) {
        throw new NotFoundException('Guardian user not found in this library');
      }

      if (guardian.role !== 'PARENT') {
        throw new BadRequestException(
          'Guardian account must have the PARENT role',
        );
      }

      const [minor] = await tx
        .select({ id: users.id, fullName: users.fullName })
        .from(users)
        .where(and(eq(users.tenantId, tenantId), eq(users.id, dto.minorUserId)))
        .limit(1);

      if (!minor) {
        throw new NotFoundException('Minor user not found in this library');
      }

      const [existing] = await tx
        .select({ id: guardianRelationships.id, revokedAt: guardianRelationships.revokedAt })
        .from(guardianRelationships)
        .where(
          and(
            eq(guardianRelationships.tenantId, tenantId),
            eq(guardianRelationships.guardianUserId, dto.guardianUserId),
            eq(guardianRelationships.minorUserId, dto.minorUserId),
          ),
        )
        .limit(1);

      if (existing && !existing.revokedAt) {
        throw new ConflictException(
          'This guardian and minor are already linked',
        );
      }

      const now = new Date();
      let relId: string;

      if (existing) {
        const [reactivated] = await tx
          .update(guardianRelationships)
          .set({
            relationship,
            verifiedAt: now,
            verifiedByUserId: actorId,
            revokedAt: null,
          })
          .where(
            and(
              eq(guardianRelationships.tenantId, tenantId),
              eq(guardianRelationships.id, existing.id),
            ),
          )
          .returning({ id: guardianRelationships.id });
        relId = reactivated.id;
      } else {
        const [created] = await tx
          .insert(guardianRelationships)
          .values({
            tenantId,
            guardianUserId: dto.guardianUserId,
            minorUserId: dto.minorUserId,
            relationship,
            verifiedAt: now,
            verifiedByUserId: actorId,
          })
          .returning({ id: guardianRelationships.id });
        relId = created.id;
      }

      const [consent] = await tx
        .insert(consentRecords)
        .values({
          tenantId,
          relationshipId: relId,
          guardianUserId: dto.guardianUserId,
          minorUserId: dto.minorUserId,
          consentScope,
          evidenceNotes: dto.evidenceNotes?.trim() || null,
          consentedAt: now,
          recordedByUserId: actorId,
        })
        .returning({ id: consentRecords.id });

      await tx.insert(auditLogs).values({
        tenantId,
        actorId,
        action: 'GUARDIAN_LINKED',
        entityType: 'GUARDIAN_RELATIONSHIP',
        entityId: relId,
        metadata: {
          guardianUserId: dto.guardianUserId,
          minorUserId: dto.minorUserId,
          relationship,
          consentScope,
          consentRecordId: consent.id,
        },
      });

      return {
        relationshipId: relId,
        consentRecordId: consent.id,
        guardianUserId: dto.guardianUserId,
        minorUserId: dto.minorUserId,
        relationship,
        consentScope,
        verifiedAt: now.toISOString(),
      };
    });
  }

  async revokeGuardianLink(
    tenantId: string,
    actorId: string,
    relationshipId: string,
  ): Promise<{ revoked: true }> {
    const now = new Date();
    return this.database.withTenant(tenantId, async (tx) => {
      const [updated] = await tx
        .update(guardianRelationships)
        .set({ revokedAt: now })
        .where(
          and(
            eq(guardianRelationships.tenantId, tenantId),
            eq(guardianRelationships.id, relationshipId),
            isNull(guardianRelationships.revokedAt),
          ),
        )
        .returning({ id: guardianRelationships.id });

      if (!updated) {
        throw new NotFoundException('Active guardian relationship not found');
      }

      await tx
        .update(consentRecords)
        .set({ revokedAt: now })
        .where(
          and(
            eq(consentRecords.tenantId, tenantId),
            eq(consentRecords.relationshipId, relationshipId),
            isNull(consentRecords.revokedAt),
          ),
        );

      await tx.insert(auditLogs).values({
        tenantId,
        actorId,
        action: 'GUARDIAN_REVOKED',
        entityType: 'GUARDIAN_RELATIONSHIP',
        entityId: relationshipId,
      });

      return { revoked: true };
    });
  }

  async listMyMinors(
    tenantId: string,
    guardianUserId: string,
  ): Promise<LinkedMinorSummary[]> {
    return this.database.withTenant(tenantId, async (tx) => {
      const rows = await tx
        .select({
          relationshipId: guardianRelationships.id,
          minorUserId: guardianRelationships.minorUserId,
          fullName: users.fullName,
          email: users.email,
          relationship: guardianRelationships.relationship,
          verifiedAt: guardianRelationships.verifiedAt,
        })
        .from(guardianRelationships)
        .innerJoin(
          users,
          and(
            eq(users.tenantId, guardianRelationships.tenantId),
            eq(users.id, guardianRelationships.minorUserId),
          ),
        )
        .where(
          and(
            eq(guardianRelationships.tenantId, tenantId),
            eq(guardianRelationships.guardianUserId, guardianUserId),
            isNull(guardianRelationships.revokedAt),
          ),
        );

      const results: LinkedMinorSummary[] = [];
      for (const row of rows) {
        const [consent] = await tx
          .select({ consentScope: consentRecords.consentScope })
          .from(consentRecords)
          .where(
            and(
              eq(consentRecords.tenantId, tenantId),
              eq(consentRecords.relationshipId, row.relationshipId),
              isNull(consentRecords.revokedAt),
            ),
          )
          .orderBy(desc(consentRecords.consentedAt))
          .limit(1);

        results.push({
          relationshipId: row.relationshipId,
          minorUserId: row.minorUserId,
          fullName: row.fullName,
          email: row.email,
          relationship: row.relationship as GuardianRelationshipType,
          consentScope: (consent?.consentScope as ConsentScope) ?? null,
          verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
        });
      }

      return results;
    });
  }

  async getMinorBorrowingHistory(
    tenantId: string,
    guardianUserId: string,
    minorUserId: string,
  ): Promise<MinorLoanRecord[]> {
    return this.database.withTenant(tenantId, async (tx) => {
      const [rel] = await tx
        .select({
          id: guardianRelationships.id,
          verifiedAt: guardianRelationships.verifiedAt,
          revokedAt: guardianRelationships.revokedAt,
        })
        .from(guardianRelationships)
        .where(
          and(
            eq(guardianRelationships.tenantId, tenantId),
            eq(guardianRelationships.guardianUserId, guardianUserId),
            eq(guardianRelationships.minorUserId, minorUserId),
          ),
        )
        .limit(1);

      if (!rel || rel.revokedAt || !rel.verifiedAt) {
        throw new ForbiddenException(
          'No active verified guardian relationship for this minor',
        );
      }

      const [consent] = await tx
        .select({ consentScope: consentRecords.consentScope })
        .from(consentRecords)
        .where(
          and(
            eq(consentRecords.tenantId, tenantId),
            eq(consentRecords.relationshipId, rel.id),
            isNull(consentRecords.revokedAt),
          ),
        )
        .orderBy(desc(consentRecords.consentedAt))
        .limit(1);

      if (!consent || consent.consentScope !== 'BORROWING_AND_HISTORY') {
        throw new ForbiddenException(
          'Active consent does not authorize viewing borrowing history',
        );
      }

      return tx
        .select({
          loanId: loans.id,
          title: catalogueItems.title,
          barcode: copies.barcode,
          status: loans.status,
          checkedOutAt: loans.checkedOutAt,
          dueAt: loans.dueAt,
          returnedAt: loans.returnedAt,
          fineMinorUnits: loans.fineMinorUnits,
        })
        .from(loans)
        .innerJoin(
          copies,
          and(eq(copies.tenantId, loans.tenantId), eq(copies.id, loans.copyId)),
        )
        .innerJoin(
          catalogueItems,
          and(
            eq(catalogueItems.tenantId, copies.tenantId),
            eq(catalogueItems.id, copies.catalogueItemId),
          ),
        )
        .where(
          and(eq(loans.tenantId, tenantId), eq(loans.userId, minorUserId)),
        )
        .orderBy(desc(loans.checkedOutAt));
    });
  }
}
