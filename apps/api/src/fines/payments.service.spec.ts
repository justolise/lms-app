import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentsService } from './payments.service.js';

describe('PaymentsService', () => {
  let service: PaymentsService;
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
    service = new PaymentsService(mockDatabase as any);
  });

  describe('normalizeMpesaPhone', () => {
    it('normalizes 07xx and +2547xx formats to 2547xxxxxxxx', () => {
      expect(service.normalizeMpesaPhone('0712345678')).toBe('254712345678');
      expect(service.normalizeMpesaPhone('+254712345678')).toBe('254712345678');
      expect(service.normalizeMpesaPhone('712345678')).toBe('254712345678');
    });

    it('rejects invalid phone numbers', () => {
      expect(() => service.normalizeMpesaPhone('12345')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('recordManualPayment', () => {
    it('posts PAYMENT fine_entry, COMPLETED payment, payment_event, and audit log', async () => {
      mockTx.select.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue([{ id: 'user-1' }]),
      });

      mockTx.insert
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: 'fe-1' }]),
          }),
        })
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([
              {
                id: 'pay-1',
                tenantId: 't-1',
                userId: 'user-1',
                amountMinorUnits: 50000,
                currency: 'KES',
                method: 'MANUAL_CASH',
                status: 'COMPLETED',
                reference: 'CASH-001',
                mpesaCheckoutRequestId: null,
                mpesaReceiptNumber: null,
                fineEntryId: 'fe-1',
              },
            ]),
          }),
        })
        .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([{}]) })
        .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([{}]) });

      const res = await service.recordManualPayment('t-1', 'staff-1', {
        userId: 'user-1',
        amountMinorUnits: 50000,
        method: 'MANUAL_CASH',
        reference: 'CASH-001',
      });

      expect(res.status).toBe('COMPLETED');
      expect(res.fineEntryId).toBe('fe-1');
    });
  });

  describe('handleMpesaCallback', () => {
    it('returns duplicate=true idempotently when payment is already COMPLETED', async () => {
      mockTx.select.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        for: vi.fn().mockResolvedValue([
          { id: 'pay-1', status: 'COMPLETED', amountMinorUnits: 50000 },
        ]),
      });

      const res = await service.handleMpesaCallback('t-1', {
        Body: { stkCallback: { CheckoutRequestID: 'ws_CO_123', ResultCode: 0 } },
      });

      expect(res).toEqual({ processed: true, duplicate: true, status: 'COMPLETED' });
      expect(mockTx.insert).not.toHaveBeenCalled();
    });

    it('reconciles ResultCode=0 callback and posts fine_entry credit', async () => {
      mockTx.select.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        for: vi.fn().mockResolvedValue([
          {
            id: 'pay-1',
            tenantId: 't-1',
            userId: 'user-1',
            receivedByUserId: 'staff-1',
            status: 'PENDING',
            amountMinorUnits: 50000,
            reference: null,
          },
        ]),
      });

      mockTx.insert
        .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([{}]) })
        .mockReturnValueOnce({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([{ id: 'fe-2' }]),
          }),
        })
        .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([{}]) });

      mockTx.update.mockReturnValueOnce({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      });

      const res = await service.handleMpesaCallback('t-1', {
        Body: {
          stkCallback: {
            CheckoutRequestID: 'ws_CO_123',
            ResultCode: 0,
            CallbackMetadata: {
              Item: [{ Name: 'MpesaReceiptNumber', Value: 'QWE123RTY' }],
            },
          },
        },
      });

      expect(res).toEqual({ processed: true, status: 'COMPLETED' });
    });

    it('rejects ResultCode=0 callback when paid Amount does not match pending payment', async () => {
      mockTx.select.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        for: vi.fn().mockResolvedValue([
          {
            id: 'pay-1',
            tenantId: 't-1',
            userId: 'user-1',
            status: 'PENDING',
            amountMinorUnits: 50000,
          },
        ]),
      });

      mockTx.insert.mockReturnValueOnce({
        values: vi.fn().mockResolvedValue([{}]),
      });

      await expect(
        service.handleMpesaCallback('t-1', {
          Body: {
            stkCallback: {
              CheckoutRequestID: 'ws_CO_123',
              ResultCode: 0,
              CallbackMetadata: {
                Item: [
                  { Name: 'Amount', Value: 100 },
                  { Name: 'MpesaReceiptNumber', Value: 'QWE123RTY' },
                ],
              },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('verifyCallbackToken', () => {
    it('rejects invalid callback token when MPESA_CALLBACK_SECRET is configured', () => {
      const original = process.env.MPESA_CALLBACK_SECRET;
      process.env.MPESA_CALLBACK_SECRET = 'super-secret-callback-token';
      try {
        expect(() => service.verifyCallbackToken('wrong-token')).toThrow(
          UnauthorizedException,
        );
        expect(() =>
          service.verifyCallbackToken('super-secret-callback-token'),
        ).not.toThrow();
      } finally {
        if (original === undefined) {
          delete process.env.MPESA_CALLBACK_SECRET;
        } else {
          process.env.MPESA_CALLBACK_SECRET = original;
        }
      }
    });
  });
});
