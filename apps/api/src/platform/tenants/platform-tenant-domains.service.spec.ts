import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PlatformTenantDomainsService } from './platform-tenant-domains.service.js';

function selectResult(rows: unknown[]) {
  const query: Record<string, any> = {};
  query.from = vi.fn().mockReturnValue(query);
  query.innerJoin = vi.fn().mockReturnValue(query);
  query.where = vi.fn().mockReturnValue(query);
  query.limit = vi.fn().mockResolvedValue(rows);
  return query;
}

describe('PlatformTenantDomainsService', () => {
  const originalTenantRootDomain = process.env.TENANT_ROOT_DOMAIN;
  let service: PlatformTenantDomainsService;
  let tx: any;
  let database: any;

  beforeEach(() => {
    process.env.TENANT_ROOT_DOMAIN = 'complace.co.ke';
    tx = {
      select: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
    };
    database = {
      db: {
        transaction: vi.fn(async (callback: (transaction: any) => unknown) => callback(tx)),
        select: vi.fn(),
      },
    };
    service = new PlatformTenantDomainsService(database);
  });

  afterEach(() => {
    if (originalTenantRootDomain === undefined) {
      delete process.env.TENANT_ROOT_DOMAIN;
    } else {
      process.env.TENANT_ROOT_DOMAIN = originalTenantRootDomain;
    }
  });

  it('registers a slug-derived hostname as PENDING_DNS and writes its audit in one transaction', async () => {
    const tenant = { id: 'tenant-1', slug: 'greenfield', status: 'ACTIVE' };
    const domain = {
      id: 'domain-1',
      tenantId: tenant.id,
      hostname: 'greenfield.complace.co.ke',
      status: 'PENDING_DNS',
    };
    tx.select
      .mockReturnValueOnce(selectResult([tenant]))
      .mockReturnValueOnce(selectResult([]));
    tx.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([domain]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue([{}]),
      });

    await expect(service.register(tenant.id, 'platform-admin-1')).resolves.toEqual(domain);
    expect(database.db.transaction).toHaveBeenCalledOnce();
    expect(tx.insert).toHaveBeenCalledTimes(2);
  });

  it('rejects a second domain for the same tenant', async () => {
    tx.select
      .mockReturnValueOnce(selectResult([{ id: 'tenant-1', slug: 'greenfield', status: 'ACTIVE' }]))
      .mockReturnValueOnce(selectResult([{ id: 'domain-1' }]));

    await expect(service.register('tenant-1', 'platform-admin-1')).rejects.toThrow(ConflictException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('returns not found for an unknown tenant', async () => {
    tx.select.mockReturnValueOnce(selectResult([]));

    await expect(service.register('missing', 'platform-admin-1')).rejects.toThrow(NotFoundException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('rejects tenant slugs that cannot form a valid hostname', async () => {
    tx.select.mockReturnValueOnce(selectResult([{ id: 'tenant-1', slug: 'invalid_slug', status: 'ACTIVE' }]));

    await expect(service.register('tenant-1', 'platform-admin-1')).rejects.toThrow(BadRequestException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('registers an approved alias hostname as PENDING_DNS', async () => {
    const tenant = { id: 'tenant-1', slug: 'akonya-library', status: 'ACTIVE' };
    const domain = {
      id: 'domain-alias',
      tenantId: tenant.id,
      hostname: 'akonya.complace.co.ke',
      status: 'PENDING_DNS',
    };
    tx.select
      .mockReturnValueOnce(selectResult([tenant]))
      .mockReturnValueOnce(selectResult([]));
    tx.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([domain]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue([{}]),
      });

    await expect(
      service.register(tenant.id, 'platform-admin-1', 'Akonya.complace.co.ke'),
    ).resolves.toEqual(domain);
    expect(tx.insert).toHaveBeenCalledTimes(2);
  });

  it('rejects hostnames outside the configured root domain', async () => {
    tx.select.mockReturnValueOnce(selectResult([
      { id: 'tenant-1', slug: 'akonya-library', status: 'ACTIVE' },
    ]));

    await expect(
      service.register('tenant-1', 'platform-admin-1', 'akonya.example.com'),
    ).rejects.toThrow(BadRequestException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('rejects reserved host labels', async () => {
    tx.select.mockReturnValueOnce(selectResult([
      { id: 'tenant-1', slug: 'akonya-library', status: 'ACTIVE' },
    ]));

    await expect(
      service.register('tenant-1', 'platform-admin-1', 'api.complace.co.ke'),
    ).rejects.toThrow(BadRequestException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('does not register a hostname for a suspended tenant', async () => {
    tx.select.mockReturnValueOnce(selectResult([
      { id: 'tenant-1', slug: 'akonya-library', status: 'SUSPENDED' },
    ]));

    await expect(
      service.register('tenant-1', 'platform-admin-1', 'akonya.complace.co.ke'),
    ).rejects.toThrow(BadRequestException);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('activates a domain and records the activation audit atomically', async () => {
    const existing = {
      id: 'domain-1',
      hostname: 'greenfield.complace.co.ke',
      status: 'PENDING_DNS',
      tenantStatus: 'ACTIVE',
    };
    const updated = { ...existing, status: 'ACTIVE' };
    tx.select.mockReturnValueOnce(selectResult([existing]));
    tx.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([updated]),
        }),
      }),
    });
    tx.insert.mockReturnValue({
      values: vi.fn().mockResolvedValue([{}]),
    });

    await expect(
      service.updateStatus('tenant-1', 'domain-1', 'ACTIVE', 'platform-admin-1'),
    ).resolves.toEqual(updated);
    expect(database.db.transaction).toHaveBeenCalledOnce();
    expect(tx.update).toHaveBeenCalledOnce();
    expect(tx.insert).toHaveBeenCalledOnce();
  });

  it('disables an active domain and records the disabling audit atomically', async () => {
    const existing = {
      id: 'domain-1',
      hostname: 'greenfield.complace.co.ke',
      status: 'ACTIVE',
      tenantStatus: 'ACTIVE',
    };
    const updated = { ...existing, status: 'DISABLED' };
    tx.select.mockReturnValueOnce(selectResult([existing]));
    tx.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([updated]),
        }),
      }),
    });
    tx.insert.mockReturnValue({
      values: vi.fn().mockResolvedValue([{}]),
    });

    await expect(
      service.updateStatus('tenant-1', 'domain-1', 'DISABLED', 'platform-admin-1'),
    ).resolves.toEqual(updated);
    expect(tx.update).toHaveBeenCalledOnce();
    expect(tx.insert).toHaveBeenCalledOnce();
  });

  it('does not activate a domain for a suspended tenant', async () => {
    tx.select.mockReturnValueOnce(selectResult([{
      id: 'domain-1',
      hostname: 'greenfield.complace.co.ke',
      status: 'PENDING_DNS',
      tenantStatus: 'SUSPENDED',
    }]));

    await expect(
      service.updateStatus('tenant-1', 'domain-1', 'ACTIVE', 'platform-admin-1'),
    ).rejects.toThrow(BadRequestException);
    expect(tx.update).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('returns not found when the domain does not belong to the requested tenant', async () => {
    tx.select.mockReturnValueOnce(selectResult([]));

    await expect(
      service.updateStatus('tenant-2', 'domain-1', 'DISABLED', 'platform-admin-1'),
    ).rejects.toThrow(NotFoundException);
    expect(tx.update).not.toHaveBeenCalled();
  });

  it('does not create a second audit event when the status is unchanged', async () => {
    const existing = {
      id: 'domain-1',
      hostname: 'greenfield.complace.co.ke',
      status: 'ACTIVE',
      tenantStatus: 'ACTIVE',
    };
    tx.select.mockReturnValueOnce(selectResult([existing]));

    await expect(
      service.updateStatus('tenant-1', 'domain-1', 'ACTIVE', 'platform-admin-1'),
    ).resolves.toEqual(existing);
    expect(tx.update).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('propagates audit failure so the enclosing transaction can roll back', async () => {
    const existing = {
      id: 'domain-1',
      hostname: 'greenfield.complace.co.ke',
      status: 'PENDING_DNS',
      tenantStatus: 'ACTIVE',
    };
    tx.select.mockReturnValueOnce(selectResult([existing]));
    tx.update.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ ...existing, status: 'ACTIVE' }]),
        }),
      }),
    });
    tx.insert.mockReturnValue({
      values: vi.fn().mockRejectedValue(new Error('audit storage unavailable')),
    });

    await expect(
      service.updateStatus('tenant-1', 'domain-1', 'ACTIVE', 'platform-admin-1'),
    ).rejects.toThrow('audit storage unavailable');
    expect(database.db.transaction).toHaveBeenCalledOnce();
  });
});
