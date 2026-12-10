import {
  ConflictException,
  ForbiddenException,
  GoneException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InvitationsService } from './invitations.service.js';

describe('InvitationsService', () => {
  let service: InvitationsService;
  let mockDb: {
    select: ReturnType<typeof vi.fn>;
  };
  let mockTx: {
    select: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let mockDatabase: {
    db: typeof mockDb;
    withTenant: ReturnType<typeof vi.fn>;
  };
  let mockIdentityService: {
    normalizeEmail: ReturnType<typeof vi.fn>;
    normalizePhone: ReturnType<typeof vi.fn>;
  };
  let mockIdentityLookupService: {
    findIdentity: ReturnType<typeof vi.fn>;
    syncIdentityInTransaction: ReturnType<typeof vi.fn>;
  };
  let mockEmailDeliveryService: {
    sendEmail: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockDb = { select: vi.fn() };
    mockTx = {
      select: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
    };
    mockDatabase = {
      db: mockDb,
      withTenant: vi.fn((_tenantId, cb) => cb(mockTx)),
    };
    mockIdentityService = {
      normalizeEmail: vi.fn((e: string) => e.trim().toLowerCase()),
      normalizePhone: vi.fn((p: string) => p.trim()),
    };
    mockIdentityLookupService = {
      findIdentity: vi.fn().mockResolvedValue([]),
      syncIdentityInTransaction: vi.fn().mockResolvedValue(undefined),
    };
    mockEmailDeliveryService = {
      sendEmail: vi.fn().mockResolvedValue(undefined),
    };

    service = new InvitationsService(
      mockDatabase as any,
      mockIdentityService as any,
      mockIdentityLookupService as any,
      mockEmailDeliveryService as any,
    );
  });

  describe('assertStaffCanInvite', () => {
    it('allows ADMIN to invite LIBRARIAN, TEACHER, MEMBER, and PARENT', () => {
      expect(() =>
        service.assertStaffCanInvite('ADMIN', 'LIBRARIAN'),
      ).not.toThrow();
      expect(() =>
        service.assertStaffCanInvite('ADMIN', 'TEACHER'),
      ).not.toThrow();
      expect(() =>
        service.assertStaffCanInvite('ADMIN', 'MEMBER'),
      ).not.toThrow();
      expect(() =>
        service.assertStaffCanInvite('ADMIN', 'PARENT'),
      ).not.toThrow();
    });

    it('forbids ADMIN from inviting another ADMIN via tenant endpoint', () => {
      expect(() => service.assertStaffCanInvite('ADMIN', 'ADMIN')).toThrow(
        ForbiddenException,
      );
    });

    it('allows LIBRARIAN to invite only MEMBER and PARENT', () => {
      expect(() =>
        service.assertStaffCanInvite('LIBRARIAN', 'MEMBER'),
      ).not.toThrow();
      expect(() =>
        service.assertStaffCanInvite('LIBRARIAN', 'PARENT'),
      ).not.toThrow();
      expect(() =>
        service.assertStaffCanInvite('LIBRARIAN', 'LIBRARIAN'),
      ).toThrow(ForbiddenException);
      expect(() =>
        service.assertStaffCanInvite('LIBRARIAN', 'TEACHER'),
      ).toThrow(ForbiddenException);
    });
  });

  describe('createInvitation', () => {
    it('hashes token, revokes previous pending invites, and emails invite link', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'tenant-1',
            name: 'Nairobi School Library',
            slug: 'nairobi-school',
            status: 'ACTIVE',
          },
        ]),
      });

      mockTx.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });

      let storedTokenHash = '';
      mockTx.insert
        .mockReturnValueOnce({
          values: vi.fn((vals: { tokenHash: string }) => {
            storedTokenHash = vals.tokenHash;
            return {
              returning: vi.fn().mockResolvedValue([
                {
                  id: 'inv-1',
                  tenantId: 'tenant-1',
                  email: 'librarian@school.ke',
                  fullName: 'Grace Librarian',
                  role: 'LIBRARIAN',
                },
              ]),
            };
          }),
        })
        .mockReturnValueOnce({
          values: vi.fn().mockResolvedValue([{}]),
        });

      const result = await service.createInvitation({
        tenantId: 'tenant-1',
        email: 'Librarian@School.ke',
        fullName: 'Grace Librarian',
        role: 'LIBRARIAN',
        invitedByUserId: 'admin-1',
      });

      expect(result.invitationId).toBe('inv-1');
      expect(result.email).toBe('librarian@school.ke');
      expect(result.emailSent).toBe(true);
      expect(storedTokenHash).toMatch(/^[a-f0-9]{64}$/);
      expect(mockEmailDeliveryService.sendEmail).toHaveBeenCalledWith(
        'librarian@school.ke',
        'Invitation to join Nairobi School Library on ComPlace',
        expect.stringContaining('/accept-invite?tenant=tenant-1&token='),
      );
    });

    it('rejects duplicate user email in the same tenant', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'tenant-1',
            name: 'Nairobi School Library',
            slug: 'nairobi-school',
            status: 'ACTIVE',
          },
        ]),
      });
      mockIdentityLookupService.findIdentity.mockResolvedValue([
        { tenantId: 'tenant-1', userId: 'u-1' },
      ]);

      await expect(
        service.createInvitation({
          tenantId: 'tenant-1',
          email: 'existing@school.ke',
          fullName: 'Existing User',
          role: 'MEMBER',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('validateInvitation & acceptInvitation', () => {
    it('rejects expired invitations', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'tenant-1',
            name: 'Nairobi School Library',
            slug: 'nairobi-school',
            status: 'ACTIVE',
          },
        ]),
      });

      mockTx.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'inv-1',
            tenantId: 'tenant-1',
            email: 'patron@school.ke',
            fullName: 'Patron One',
            role: 'MEMBER',
            acceptedAt: null,
            revokedAt: null,
            expiresAt: new Date(Date.now() - 60_000),
          },
        ]),
      });

      await expect(
        service.validateInvitation('tenant-1', 'raw-token-value-123456'),
      ).rejects.toThrow(GoneException);
    });

    it('activates account, syncs identity, marks accepted, and sends confirmation email', async () => {
      mockDb.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'tenant-1',
            name: 'Nairobi School Library',
            slug: 'nairobi-school',
            status: 'ACTIVE',
          },
        ]),
      });

      mockTx.select.mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([
          {
            id: 'inv-1',
            tenantId: 'tenant-1',
            email: 'patron@school.ke',
            fullName: 'Patron One',
            role: 'MEMBER',
            acceptedAt: null,
            revokedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
          },
        ]),
      });

      mockTx.insert
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([
              {
                id: 'user-1',
                tenantId: 'tenant-1',
                fullName: 'Patron One',
                email: 'patron@school.ke',
                role: 'MEMBER',
              },
            ]),
          }),
        })
        .mockReturnValueOnce({
          values: vi.fn().mockResolvedValue([{}]),
        });

      mockTx.update.mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });

      const res = await service.acceptInvitation({
        tenantId: 'tenant-1',
        token: 'raw-token-value-123456',
        password: 'StrongPassword123!',
      });

      expect(res.userId).toBe('user-1');
      expect(res.role).toBe('MEMBER');
      expect(
        mockIdentityLookupService.syncIdentityInTransaction,
      ).toHaveBeenCalledWith(
        mockTx,
        'tenant-1',
        'user-1',
        'EMAIL',
        'patron@school.ke',
      );
      expect(mockEmailDeliveryService.sendEmail).toHaveBeenCalledWith(
        'patron@school.ke',
        'Your Nairobi School Library ComPlace account is active',
        expect.stringContaining('/libraries/nairobi-school/login'),
      );
    });
  });
});
