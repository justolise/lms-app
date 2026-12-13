import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuardiansService } from './guardians.service.js';

function selectChain(rows: unknown[]) {
  return {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
  };
}

describe('GuardiansService', () => {
  let service: GuardiansService;
  let mockTx: {
    select: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockTx = {
      select: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
    };
    const mockDatabase = {
      withTenant: vi.fn((_t, cb) => cb(mockTx)),
    };
    service = new GuardiansService(mockDatabase as any);
  });

  it('rejects linking a user to themselves', async () => {
    await expect(
      service.linkGuardian('t-1', 'admin-1', {
        guardianUserId: 'u-1',
        minorUserId: 'u-1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects guardian accounts that do not have the PARENT role', async () => {
    mockTx.select.mockReturnValueOnce(
      selectChain([{ id: 'g-1', role: 'MEMBER', fullName: 'Not Parent' }]),
    );

    await expect(
      service.linkGuardian('t-1', 'admin-1', {
        guardianUserId: 'g-1',
        minorUserId: 'm-1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks borrowing history when no verified relationship exists', async () => {
    mockTx.select.mockReturnValueOnce(selectChain([]));

    await expect(
      service.getMinorBorrowingHistory('t-1', 'g-1', 'm-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks borrowing history when consent scope is MEMBERSHIP_ONLY', async () => {
    mockTx.select
      .mockReturnValueOnce(
        selectChain([
          { id: 'rel-1', verifiedAt: new Date(), revokedAt: null },
        ]),
      )
      .mockReturnValueOnce(selectChain([{ consentScope: 'MEMBERSHIP_ONLY' }]));

    await expect(
      service.getMinorBorrowingHistory('t-1', 'g-1', 'm-1'),
    ).rejects.toThrow(ForbiddenException);
  });
});
