import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq, or } from 'drizzle-orm';
import { DatabaseService } from '../../database/database.service.js';
import { libraryDomains, platformAuditLogs, tenants } from '../../database/schema.js';

const RESERVED_HOST_LABELS = new Set([
  'app', 'www', 'api', 'admin', 'platform', 'auth', 'public', 'system',
  'libraries', 'browse', 'login', 'legal', 'support', 'dashboard', 'settings',
  'users', 'circulation', 'catalogue', 'holds', 'fines', 'members',
]);

@Injectable()
export class PlatformTenantDomainsService {
  constructor(private readonly database: DatabaseService) {}

  private getDomainSuffix(): string {
    const suffix = (
      process.env.TENANT_ROOT_DOMAIN ||
      process.env.ROOT_DOMAIN ||
      ''
    )
      .trim()
      .toLowerCase()
      .replace(/^\.+|\.+$/g, '');

    if (!suffix) {
      throw new BadRequestException(
        'TENANT_ROOT_DOMAIN must be configured before registering library subdomains',
      );
    }
    return suffix;
  }

  private hostnameForSlug(slug: string): string {
    return this.validateHostname(`${slug.trim().toLowerCase()}.${this.getDomainSuffix()}`);
  }

  private validateHostname(candidate: string): string {
    const suffix = this.getDomainSuffix();
    const hostname = candidate.trim().toLowerCase().replace(/\.$/, '');
    const suffixWithDot = `.${suffix}`;

    if (
      hostname.length > 253 ||
      !hostname.endsWith(suffixWithDot)
    ) {
      throw new BadRequestException(
        `Hostname must be a single-level subdomain of ${suffix}`,
      );
    }

    const label = hostname.slice(0, -suffixWithDot.length);
    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) ||
      RESERVED_HOST_LABELS.has(label)
    ) {
      throw new BadRequestException(
        'Hostname contains an invalid or reserved subdomain label',
      );
    }

    return hostname;
  }

  async register(tenantId: string, actorId: string, requestedHostname?: string) {
    try {
      return await this.database.db.transaction(async (tx) => {
        const [tenant] = await tx
          .select({ id: tenants.id, slug: tenants.slug, status: tenants.status })
          .from(tenants)
          .where(eq(tenants.id, tenantId))
          .limit(1);

        if (!tenant) throw new NotFoundException('Library tenant not found');
        if (tenant.status !== 'ACTIVE') {
          throw new BadRequestException('A hostname can only be registered for an active library');
        }

        const hostname = requestedHostname
          ? this.validateHostname(requestedHostname)
          : this.hostnameForSlug(tenant.slug);

        const [existing] = await tx
          .select({ id: libraryDomains.id, tenantId: libraryDomains.tenantId })
          .from(libraryDomains)
          .where(
            or(
              eq(libraryDomains.tenantId, tenantId),
              eq(libraryDomains.hostname, hostname),
            ),
          )
          .limit(1);

        if (existing?.tenantId === tenantId) {
          throw new ConflictException('A hostname is already registered for this library');
        }
        if (existing) {
          throw new ConflictException('This hostname is already registered');
        }

        const [domain] = await tx
          .insert(libraryDomains)
          .values({ tenantId, hostname, status: 'PENDING_DNS' })
          .returning();

        await tx.insert(platformAuditLogs).values({
          actorId,
          action: 'LIBRARY_DOMAIN_REGISTERED',
          entityType: 'LIBRARY_DOMAIN',
          entityId: domain.id,
          metadata: { tenantId, hostname, status: domain.status },
        });

        return domain;
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        throw new ConflictException('This hostname or library domain is already registered');
      }
      throw error;
    }
  }

  async list(tenantId: string) {
    const [tenant] = await this.database.db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);
    if (!tenant) throw new NotFoundException('Library tenant not found');

    return this.database.db
      .select()
      .from(libraryDomains)
      .where(eq(libraryDomains.tenantId, tenantId));
  }

  async updateStatus(
    tenantId: string,
    domainId: string,
    status: 'ACTIVE' | 'DISABLED',
    actorId: string,
  ) {
    return this.database.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: libraryDomains.id,
          hostname: libraryDomains.hostname,
          status: libraryDomains.status,
          tenantStatus: tenants.status,
        })
        .from(libraryDomains)
        .innerJoin(tenants, eq(libraryDomains.tenantId, tenants.id))
        .where(
          and(
            eq(libraryDomains.id, domainId),
            eq(libraryDomains.tenantId, tenantId),
          ),
        )
        .limit(1);

      if (!existing) throw new NotFoundException('Library subdomain not found');
      if (status === 'ACTIVE' && existing.tenantStatus !== 'ACTIVE') {
        throw new BadRequestException('A suspended library subdomain cannot be activated');
      }
      if (existing.status === status) return existing;

      const now = new Date();
      const [updated] = await tx
        .update(libraryDomains)
        .set({
          status,
          activatedAt: status === 'ACTIVE' ? now : null,
          updatedAt: now,
        })
        .where(
          and(
            eq(libraryDomains.id, domainId),
            eq(libraryDomains.tenantId, tenantId),
          ),
        )
        .returning();

      await tx.insert(platformAuditLogs).values({
        actorId,
        action: status === 'ACTIVE'
          ? 'LIBRARY_DOMAIN_ACTIVATED'
          : 'LIBRARY_DOMAIN_DISABLED',
        entityType: 'LIBRARY_DOMAIN',
        entityId: domainId,
        metadata: {
          tenantId,
          hostname: existing.hostname,
          previousStatus: existing.status,
          newStatus: status,
        },
      });

      return updated;
    });
  }
}
