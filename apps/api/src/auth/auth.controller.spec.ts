import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session/session.service.js';
import { TokenService } from './token/token.service.js';
import { OtpService } from './otp/otp.service.js';
import { PublicService } from '../public/public.service.js';

describe('AuthController', () => {
  const membership = {
    userId: '11111111-1111-4111-8111-111111111111',
    tenantId: '22222222-2222-4222-8222-222222222222',
    tenantName: 'Central Library',
    fullName: 'Jane Member',
    role: 'MEMBER' as const,
    mustChangePassword: false,
  };

  const session = {
    sessionId: '33333333-3333-4333-8333-333333333333',
    accessToken: 'test-access-token',
    refreshToken: 'test-refresh-token',
    expiresAt: new Date('2026-11-28T00:00:00.000Z'),
  };

  const authService = {
    verifyCredentials: vi.fn(),
    getActiveMembership: vi.fn(),
    changePassword: vi.fn(),
  };

  const sessionService = {
    createSession: vi.fn(),
    refreshSession: vi.fn(),
    listSessions: vi.fn(),
    revokeSession: vi.fn(),
    revokeAllUserSessionsExcept: vi.fn(),
  };

  const tokenService = {
    signLibrarySelectionToken: vi.fn(),
    verifyLibrarySelectionToken: vi.fn(),
  };

  const otpService = {
    requestPasswordReset: vi.fn(),
    verifyAndResetPassword: vi.fn(),
  };

  const publicService = {
    resolveTenantByHostname: vi.fn(),
  };

  let controller: AuthController;

  let response: {
    cookie: ReturnType<typeof vi.fn>;
    clearCookie: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.resetAllMocks();

    controller = new AuthController(
      authService as unknown as AuthService,
      sessionService as unknown as SessionService,
      tokenService as unknown as TokenService,
      otpService as unknown as OtpService,
      publicService as unknown as PublicService,
    );

    response = {
      cookie: vi.fn(),
      clearCookie: vi.fn(),
    };

    sessionService.createSession.mockResolvedValue(session);
  });

  describe('login', () => {
    it('creates a session when the user has one library membership', async () => {
      authService.verifyCredentials.mockResolvedValue([membership]);

      const result = await controller.login(
        {
          type: 'EMAIL',
          identifier: 'jane@example.com',
          password: 'password123',
        },
        { headers: {} } as any,
        'Test Browser',
        response as unknown as Response,
      );

      expect(authService.verifyCredentials).toHaveBeenCalledWith(
        'EMAIL',
        'jane@example.com',
        'password123',
      );

      expect(sessionService.createSession).toHaveBeenCalledWith({
        userId: membership.userId,
        tenantId: membership.tenantId,
        role: membership.role,
        deviceName: 'Test Browser',
        mustChangePassword: false,
      });

      expect(response.cookie).toHaveBeenCalledTimes(2);
      expect(response.clearCookie).toHaveBeenCalledTimes(1);

      expect(result).toMatchObject({
        authenticated: true,
        user: {
          id: membership.userId,
          fullName: membership.fullName,
          role: membership.role,
        },
        library: {
          id: membership.tenantId,
          name: membership.tenantName,
        },
      });
      expect(result).not.toHaveProperty('accessToken');
      expect(result).not.toHaveProperty('refreshToken');
    });

    it('rejects login when tenantSlug does not match any verified membership', async () => {
      authService.verifyCredentials.mockResolvedValue([
        {
          userId: 'user-1',
          tenantId: 'tenant-1',
          tenantSlug: 'akonya-library',
          tenantName: 'Akonya Library',
          fullName: 'Test Patron',
          role: 'MEMBER',
        },
      ]);

      await expect(
        controller.login(
          {
            type: 'EMAIL',
            identifier: 'patron@example.com',
            password: 'Password123!',
            tenantSlug: 'greenpark',
          },
          { headers: {} } as any,
          'Test Browser',
          response as any,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(sessionService.createSession).not.toHaveBeenCalled();
    });

    it('rejects login from an unregistered tenant hostname even when tenantSlug is omitted', async () => {
      const originalRoot = process.env.TENANT_ROOT_DOMAIN;
      process.env.TENANT_ROOT_DOMAIN = 'example.test';
      try {
        authService.verifyCredentials.mockResolvedValue([membership]);
        publicService.resolveTenantByHostname.mockRejectedValue(
          new NotFoundException('No active library is available for this hostname'),
        );

        await expect(
          controller.login(
            {
              type: 'EMAIL',
              identifier: 'jane@example.com',
              password: 'password123',
            },
            { hostname: 'greenpark.example.test', headers: {} } as any,
            'Test Browser',
            response as any,
          ),
        ).rejects.toThrow(UnauthorizedException);

        expect(sessionService.createSession).not.toHaveBeenCalled();
      } finally {
        if (originalRoot === undefined) {
          delete process.env.TENANT_ROOT_DOMAIN;
        } else {
          process.env.TENANT_ROOT_DOMAIN = originalRoot;
        }
      }
    });

    it('matches a tenant hostname alias to its canonical tenant ID', async () => {
      const originalRoot = process.env.TENANT_ROOT_DOMAIN;
      process.env.TENANT_ROOT_DOMAIN = 'example.test';
      try {
        authService.verifyCredentials.mockResolvedValue([{
          ...membership,
          tenantSlug: 'akonya-library',
          tenantName: 'Akonya Library',
        }]);
        publicService.resolveTenantByHostname.mockResolvedValue({
          id: membership.tenantId,
          slug: 'akonya-library',
        });

        const result = await controller.login(
          {
            type: 'EMAIL',
            identifier: 'jane@example.com',
            password: 'password123',
          },
          { hostname: 'akonya.example.test', headers: {} } as any,
          'Test Browser',
          response as any,
        );

        expect(publicService.resolveTenantByHostname).toHaveBeenCalledWith(
          'akonya.example.test',
        );
        expect(sessionService.createSession).toHaveBeenCalledWith(
          expect.objectContaining({ tenantId: membership.tenantId }),
        );
        expect(result).toMatchObject({
          authenticated: true,
          library: { id: membership.tenantId, name: 'Central Library' },
        });
      } finally {
        if (originalRoot === undefined) {
          delete process.env.TENANT_ROOT_DOMAIN;
        } else {
          process.env.TENANT_ROOT_DOMAIN = originalRoot;
        }
      }
    });

    it('rejects an Akonya membership when the registered request hostname belongs to Greenpark', async () => {
      const originalRoot = process.env.TENANT_ROOT_DOMAIN;
      process.env.TENANT_ROOT_DOMAIN = 'example.test';
      try {
        authService.verifyCredentials.mockResolvedValue([{
          ...membership,
          tenantSlug: 'akonya-library',
          tenantName: 'Akonya Library',
        }]);
        publicService.resolveTenantByHostname.mockResolvedValue({
          id: '44444444-4444-4444-8444-444444444444',
          slug: 'greenpark',
        });

        await expect(
          controller.login(
            {
              type: 'EMAIL',
              identifier: 'jane@example.com',
              password: 'password123',
            },
            { hostname: 'greenpark.example.test', headers: {} } as any,
            'Test Browser',
            response as any,
          ),
        ).rejects.toThrow(UnauthorizedException);

        expect(sessionService.createSession).not.toHaveBeenCalled();
      } finally {
        if (originalRoot === undefined) {
          delete process.env.TENANT_ROOT_DOMAIN;
        } else {
          process.env.TENANT_ROOT_DOMAIN = originalRoot;
        }
      }
    });

    it('rejects a client-supplied tenant slug that conflicts with the resolved alias tenant', async () => {
      const originalRoot = process.env.TENANT_ROOT_DOMAIN;
      process.env.TENANT_ROOT_DOMAIN = 'example.test';
      try {
        authService.verifyCredentials.mockResolvedValue([membership]);
        publicService.resolveTenantByHostname.mockResolvedValue({
          id: membership.tenantId,
          slug: 'akonya-library',
        });

        await expect(
          controller.login(
            {
              type: 'EMAIL',
              identifier: 'jane@example.com',
              password: 'password123',
              tenantSlug: 'greenpark',
            },
            { hostname: 'akonya.example.test', headers: {} } as any,
            'Test Browser',
            response as any,
          ),
        ).rejects.toThrow(UnauthorizedException);

        expect(sessionService.createSession).not.toHaveBeenCalled();
      } finally {
        if (originalRoot === undefined) {
          delete process.env.TENANT_ROOT_DOMAIN;
        } else {
          process.env.TENANT_ROOT_DOMAIN = originalRoot;
        }
      }
    });

    it('auto-detects EMAIL when type is omitted and identifier contains @', async () => {
      authService.verifyCredentials.mockResolvedValue([membership]);

      await controller.login(
        {
          identifier: 'jane@example.com',
          password: 'password123',
        },
        { headers: {} } as any,
        'Test Browser',
        response as unknown as Response,
      );

      expect(authService.verifyCredentials).toHaveBeenCalledWith(
        'EMAIL',
        'jane@example.com',
        'password123',
      );
    });

    it('auto-detects PHONE when type is omitted and identifier does not contain @', async () => {
      authService.verifyCredentials.mockResolvedValue([membership]);

      await controller.login(
        {
          identifier: '0712345678',
          password: 'password123',
        },
        { headers: {} } as any,
        'Test Browser',
        response as unknown as Response,
      );

      expect(authService.verifyCredentials).toHaveBeenCalledWith(
        'PHONE',
        '0712345678',
        'password123',
      );
    });

    it('requires library selection when the user has multiple memberships', async () => {
      const secondMembership = {
        ...membership,
        tenantId: '44444444-4444-4444-8444-444444444444',
        tenantName: 'Westlands Library',
      };

      authService.verifyCredentials.mockResolvedValue([
        membership,
        secondMembership,
      ]);

      tokenService.signLibrarySelectionToken.mockResolvedValue(
        'selection-token',
      );

      const result = await controller.login(
        {
          type: 'EMAIL',
          identifier: 'jane@example.com',
          password: 'password123',
        },
        { headers: {} } as any,
        'Test Browser',
        response as unknown as Response,
      );

      expect(tokenService.signLibrarySelectionToken).toHaveBeenCalledWith({
        memberships: [
          {
            tenantId: membership.tenantId,
            userId: membership.userId,
          },
          {
            tenantId: secondMembership.tenantId,
            userId: secondMembership.userId,
          },
        ],
      });

      expect(sessionService.createSession).not.toHaveBeenCalled();

      expect(response.cookie).toHaveBeenCalledWith(
        'library_selection_token',
        'selection-token',
        expect.objectContaining({
          httpOnly: true,
          path: '/api/auth/select-membership',
        }),
      );

      expect(result).toMatchObject({
        requiresLibrarySelection: true,
        memberships: [
          {
            tenantId: membership.tenantId,
            tenantName: membership.tenantName,
            role: membership.role,
          },
          {
            tenantId: secondMembership.tenantId,
            tenantName: secondMembership.tenantName,
            role: secondMembership.role,
          },
        ],
      });
    });

    it('does not create a session when credential verification fails', async () => {
      authService.verifyCredentials.mockRejectedValue(
        new UnauthorizedException('Invalid credentials'),
      );

      await expect(
        controller.login(
          {
            type: 'EMAIL',
            identifier: 'jane@example.com',
            password: 'wrong-password',
          },
          { headers: {} } as any,
          undefined,
          response as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(sessionService.createSession).not.toHaveBeenCalled();
    });
  });

  describe('selectMembership', () => {
    const request = {
      headers: {
        cookie: 'library_selection_token=selection-token',
      },
    } as unknown as Request;

    it('creates a session for a verified library membership', async () => {
      tokenService.verifyLibrarySelectionToken.mockResolvedValue({
        memberships: [
          {
            tenantId: membership.tenantId,
            userId: membership.userId,
          },
        ],
      });

      authService.getActiveMembership.mockResolvedValue(membership);

      const result = await controller.selectMembership(
        { tenantId: membership.tenantId },
        request,
        'Test Browser',
        response as unknown as Response,
      );

      expect(authService.getActiveMembership).toHaveBeenCalledWith(
        membership.userId,
        membership.tenantId,
      );

      expect(sessionService.createSession).toHaveBeenCalledWith({
        userId: membership.userId,
        tenantId: membership.tenantId,
        role: membership.role,
        deviceName: 'Test Browser',
        mustChangePassword: false,
      });

      expect(response.cookie).toHaveBeenCalledTimes(2);
      expect(response.clearCookie).toHaveBeenCalledTimes(1);

      expect(result).toMatchObject({
        authenticated: true,
        library: {
          id: membership.tenantId,
          name: membership.tenantName,
        },
      });
      expect(result).not.toHaveProperty('accessToken');
      expect(result).not.toHaveProperty('refreshToken');
    });

    it('rejects login when tenantSlug does not match any verified membership', async () => {
      authService.verifyCredentials.mockResolvedValue([
        {
          userId: 'user-1',
          tenantId: 'tenant-1',
          tenantSlug: 'akonya-library',
          tenantName: 'Akonya Library',
          fullName: 'Test Patron',
          role: 'MEMBER',
        },
      ]);

      await expect(
        controller.login(
          {
            type: 'EMAIL',
            identifier: 'patron@example.com',
            password: 'Password123!',
            tenantSlug: 'greenpark',
          },
          { headers: {} } as any,
          'Test Browser',
          response as any,
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(sessionService.createSession).not.toHaveBeenCalled();
    });

    it('rejects login when Origin subdomain is greenpark even if tenantSlug is omitted', async () => {
      const originalRoot = process.env.TENANT_ROOT_DOMAIN;
      process.env.TENANT_ROOT_DOMAIN = 'example.test';
      try {
        authService.verifyCredentials.mockResolvedValue([
          {
            userId: 'user-1',
            tenantId: 'tenant-1',
            tenantSlug: 'akonya-library',
            tenantName: 'Akonya Library',
            fullName: 'Test Patron',
            role: 'MEMBER',
          },
        ]);

        await expect(
          controller.login(
            {
              type: 'EMAIL',
              identifier: 'patron@example.com',
              password: 'Password123!',
            },
            {
              headers: { origin: 'https://greenpark.example.test' },
            } as any,
            'Test Browser',
            response as any,
          ),
        ).rejects.toThrow(UnauthorizedException);

        expect(sessionService.createSession).not.toHaveBeenCalled();
      } finally {
        if (originalRoot === undefined) {
          delete process.env.TENANT_ROOT_DOMAIN;
        } else {
          process.env.TENANT_ROOT_DOMAIN = originalRoot;
        }
      }
    });

    it('rejects a library not included in the selection token', async () => {
      tokenService.verifyLibrarySelectionToken.mockResolvedValue({
        memberships: [
          {
            tenantId: membership.tenantId,
            userId: membership.userId,
          },
        ],
      });

      await expect(
        controller.selectMembership(
          { tenantId: '55555555-5555-4555-8555-555555555555' },
          request,
          undefined,
          response as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(authService.getActiveMembership).not.toHaveBeenCalled();
      expect(sessionService.createSession).not.toHaveBeenCalled();
    });

    it('rejects an expired or invalid selection token', async () => {
      tokenService.verifyLibrarySelectionToken.mockRejectedValue(
        new UnauthorizedException('Invalid or expired library selection token'),
      );

      await expect(
        controller.selectMembership(
          { tenantId: membership.tenantId },
          request,
          undefined,
          response as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(sessionService.createSession).not.toHaveBeenCalled();
    });

    it('rejects a request without a selection cookie', async () => {
      const requestWithoutCookie = {
        headers: {},
      } as unknown as Request;

      await expect(
        controller.selectMembership(
          { tenantId: membership.tenantId },
          requestWithoutCookie,
          undefined,
          response as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(tokenService.verifyLibrarySelectionToken).not.toHaveBeenCalled();
    });
  });
});
