import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PlatformTenantDomainsService } from './platform-tenant-domains.service.js';

describe('PlatformTenantDomainsService', () => {
  let service: PlatformTenantDomainsService;
  let db: any;

  beforeEach(() => {
    db = {
      select: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
    };
    service = new PlatformTenantDomainsService({ db } as any);
  });

  it('registers a slug-derived hostname as PENDING_DNS and audits it', async () => {
    const tenant = { id: 'tenant-1', slug: 'greenfield' };
    const tenantQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([tenant]),
    };
    const domainQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    db.select.mockReturnValueOnce(tenantQuery).mockReturnValueOnce(domainQuery);

    const domain = {
      id: 'domain-1',
      tenantId: tenant.id,
      hostname: 'greenfield.complace.co.ke',
      status: 'PENDING_DNS',
    };
    db.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([domain]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue([{}]),
      });

    await expect(service.register(tenant.id, 'platform-admin-1')).resolves.toEqual(domain);
    expect(db.insert).toHaveBeenCalledTimes(2);
  });

  it('rejects a second domain for the same tenant', async () => {
    db.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'tenant-1', slug: 'greenfield' }]),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'domain-1' }]),
      });

    await expect(service.register('tenant-1', 'platform-admin-1')).rejects.toThrow(ConflictException);
  });

  it('returns not found for an unknown tenant', async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    });

    await expect(service.register('missing', 'platform-admin-1')).rejects.toThrow(NotFoundException);
  });
});
