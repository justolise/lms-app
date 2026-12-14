import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import {
  auditLogs,
  fineEntries,
  paymentEvents,
  payments,
  users,
} from '../database/schema.js';
import type {
  InitiateMpesaStkDto,
  RecordManualPaymentDto,
} from './dto/payments.dto.js';
import type {
  MpesaStkCallbackPayload,
  PaymentRecordResult,
} from './interfaces/payments.interfaces.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private readonly database: DatabaseService) {}

  normalizeMpesaPhone(rawPhone: string): string {
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if (digits.startsWith('0') && digits.length === 10) {
      return `254${digits.slice(1)}`;
    }
    if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) {
      return `254${digits}`;
    }
    throw new BadRequestException(
      'Invalid Kenyan M-Pesa phone number (expected 2547XXXXXXXX or 07XXXXXXXX)',
    );
  }

  async recordManualPayment(
    tenantId: string,
    actorId: string,
    dto: RecordManualPaymentDto,
  ): Promise<PaymentRecordResult> {
    return this.database.withTenant(tenantId, async (tx) => {
      const [member] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.tenantId, tenantId), eq(users.id, dto.userId)))
        .limit(1);

      if (!member) {
        throw new NotFoundException('Member not found in this library');
      }

      const [ledgerRow] = await tx
        .insert(fineEntries)
        .values({
          tenantId,
          userId: dto.userId,
          entryType: 'PAYMENT',
          amountMinorUnits: dto.amountMinorUnits,
          notes:
            dto.notes?.trim() ||
            `Manual payment (${dto.method})${dto.reference ? ` ref=${dto.reference}` : ''}`,
          actorId,
        })
        .returning({ id: fineEntries.id });

      const [payment] = await tx
        .insert(payments)
        .values({
          tenantId,
          userId: dto.userId,
          amountMinorUnits: dto.amountMinorUnits,
          currency: 'KES',
          method: dto.method,
          status: 'COMPLETED',
          reference: dto.reference?.trim() || null,
          fineEntryId: ledgerRow.id,
          receivedByUserId: actorId,
          notes: dto.notes?.trim() || null,
        })
        .returning();

      await tx.insert(paymentEvents).values({
        tenantId,
        paymentId: payment.id,
        eventType: 'MANUAL_RECORDED',
        payload: {
          method: dto.method,
          reference: dto.reference ?? null,
          actorId,
        },
      });

      await tx.insert(auditLogs).values({
        tenantId,
        actorId,
        action: 'PAYMENT_RECORDED',
        entityType: 'PAYMENT',
        entityId: payment.id,
        metadata: {
          userId: dto.userId,
          method: dto.method,
          amountMinorUnits: dto.amountMinorUnits,
        },
      });

      return {
        paymentId: payment.id,
        tenantId: payment.tenantId,
        userId: payment.userId,
        amountMinorUnits: payment.amountMinorUnits,
        currency: payment.currency,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        mpesaCheckoutRequestId: payment.mpesaCheckoutRequestId,
        mpesaReceiptNumber: payment.mpesaReceiptNumber,
        fineEntryId: payment.fineEntryId,
      };
    });
  }

  async initiateMpesaStkPush(
    tenantId: string,
    actorId: string,
    dto: InitiateMpesaStkDto,
  ): Promise<PaymentRecordResult> {
    const normalizedPhone = this.normalizeMpesaPhone(dto.phoneNumber);
    const amountKes = Math.ceil(dto.amountMinorUnits / 100);

    const consumerKey = process.env.MPESA_CONSUMER_KEY?.trim();
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET?.trim();
    const shortCode = process.env.MPESA_SHORTCODE?.trim();
    const passkey = process.env.MPESA_PASSKEY?.trim();

    let checkoutRequestId: string;

    if (consumerKey && consumerSecret && shortCode && passkey) {
      const baseUrl =
        process.env.MPESA_ENV === 'production'
          ? 'https://api.safaricom.co.ke'
          : 'https://sandbox.safaricom.co.ke';

      const basicAuth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString(
        'base64',
      );
      const tokenRes = await fetch(
        `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        { headers: { Authorization: `Basic ${basicAuth}` } },
      );

      if (!tokenRes.ok) {
        throw new ServiceUnavailableException(
          'Failed to authenticate with M-Pesa Daraja API',
        );
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      const timestamp = new Date()
        .toISOString()
        .replace(/[-:T.Z]/g, '')
        .slice(0, 14);
      const password = Buffer.from(
        `${shortCode}${passkey}${timestamp}`,
      ).toString('base64');

      const callbackBase = (process.env.API_URL ?? '')
        .trim()
        .replace(/\/+$/, '');
      if (!callbackBase) {
        throw new BadRequestException(
          'API_URL must be configured to initiate M-Pesa STK Push callbacks',
        );
      }

      const callbackSecret = (process.env.MPESA_CALLBACK_SECRET ?? '').trim();
      const callbackUrl = callbackSecret
        ? `${callbackBase}/api/v1/fines/payments/mpesa/callback/${tenantId}?token=${encodeURIComponent(callbackSecret)}`
        : `${callbackBase}/api/v1/fines/payments/mpesa/callback/${tenantId}`;

      const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          BusinessShortCode: shortCode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: amountKes,
          PartyA: normalizedPhone,
          PartyB: shortCode,
          PhoneNumber: normalizedPhone,
          CallBackURL: callbackUrl,
          AccountReference: 'ComPlaceLibrary',
          TransactionDesc: 'Library Fine Payment',
        }),
      });

      if (!stkRes.ok) {
        throw new ServiceUnavailableException(
          'M-Pesa STK Push initiation failed',
        );
      }

      const stkData = (await stkRes.json()) as { CheckoutRequestID?: string };
      if (!stkData.CheckoutRequestID) {
        throw new ServiceUnavailableException(
          'M-Pesa STK Push did not return CheckoutRequestID',
        );
      }
      checkoutRequestId = stkData.CheckoutRequestID;
    } else if (process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException(
        'M-Pesa Daraja credentials are not configured',
      );
    } else {
      checkoutRequestId = `ws_CO_DEV_${randomUUID()}`;
      this.logger.warn(
        `[DEV MPESA STK] phone=${normalizedPhone} amountKES=${amountKes} checkoutId=${checkoutRequestId}`,
      );
    }

    return this.database.withTenant(tenantId, async (tx) => {
      const [payment] = await tx
        .insert(payments)
        .values({
          tenantId,
          userId: dto.userId,
          amountMinorUnits: dto.amountMinorUnits,
          currency: 'KES',
          method: 'MPESA_STK',
          status: 'PENDING',
          mpesaCheckoutRequestId: checkoutRequestId,
          receivedByUserId: actorId,
          notes: dto.notes?.trim() || null,
        })
        .returning();

      await tx.insert(paymentEvents).values({
        tenantId,
        paymentId: payment.id,
        eventType: 'INITIATED',
        payload: { phoneNumber: normalizedPhone, amountKes, checkoutRequestId },
      });

      return {
        paymentId: payment.id,
        tenantId: payment.tenantId,
        userId: payment.userId,
        amountMinorUnits: payment.amountMinorUnits,
        currency: payment.currency,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        mpesaCheckoutRequestId: payment.mpesaCheckoutRequestId,
        mpesaReceiptNumber: payment.mpesaReceiptNumber,
        fineEntryId: payment.fineEntryId,
      };
    });
  }

  verifyCallbackToken(providedToken: string | undefined): void {
    const expected = (process.env.MPESA_CALLBACK_SECRET ?? '').trim();
    if (!expected) {
      if (process.env.NODE_ENV === 'production') {
        throw new UnauthorizedException(
          'M-Pesa callback verification secret is not configured',
        );
      }
      return;
    }

    const candidate = (providedToken ?? '').trim();
    const expectedBuf = Buffer.from(expected, 'utf8');
    const candidateBuf = Buffer.from(candidate, 'utf8');

    if (
      expectedBuf.length === 0 ||
      expectedBuf.length !== candidateBuf.length ||
      !timingSafeEqual(expectedBuf, candidateBuf)
    ) {
      throw new UnauthorizedException('Invalid M-Pesa callback token');
    }
  }

  async handleMpesaCallback(
    tenantId: string,
    payload: MpesaStkCallbackPayload,
  ): Promise<{ processed: boolean; duplicate?: boolean; status?: string }> {
    const stk = payload.Body?.stkCallback;
    const checkoutRequestId = stk?.CheckoutRequestID;

    if (!checkoutRequestId) {
      throw new BadRequestException('Missing CheckoutRequestID in callback');
    }

    return this.database.withTenant(tenantId, async (tx) => {
      const [payment] = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.tenantId, tenantId),
            eq(payments.mpesaCheckoutRequestId, checkoutRequestId),
          ),
        )
        .limit(1)
        .for('update');

      if (!payment) {
        throw new NotFoundException('Payment for CheckoutRequestID not found');
      }

      if (payment.status === 'COMPLETED') {
        return { processed: true, duplicate: true, status: 'COMPLETED' };
      }

      await tx.insert(paymentEvents).values({
        tenantId,
        paymentId: payment.id,
        eventType: 'STK_CALLBACK',
        payload,
      });

      if (stk?.ResultCode === 0) {
        const amountItem = stk.CallbackMetadata?.Item?.find(
          (i) => i.Name === 'Amount',
        );
        if (amountItem?.Value !== undefined && amountItem?.Value !== null) {
          const paidMinorUnits = Math.round(Number(amountItem.Value) * 100);
          if (
            !Number.isFinite(paidMinorUnits) ||
            paidMinorUnits !== payment.amountMinorUnits
          ) {
            throw new BadRequestException(
              'M-Pesa callback amount does not match pending payment amount',
            );
          }
        }

        const receiptItem = stk.CallbackMetadata?.Item?.find(
          (i) => i.Name === 'MpesaReceiptNumber',
        );
        const receiptNumber = receiptItem?.Value
          ? String(receiptItem.Value)
          : null;

        const [ledgerRow] = await tx
          .insert(fineEntries)
          .values({
            tenantId,
            userId: payment.userId,
            entryType: 'PAYMENT',
            amountMinorUnits: payment.amountMinorUnits,
            notes: `M-Pesa payment${receiptNumber ? ` (${receiptNumber})` : ''}`,
            actorId: payment.receivedByUserId ?? payment.userId,
          })
          .returning({ id: fineEntries.id });

        await tx
          .update(payments)
          .set({
            status: 'COMPLETED',
            mpesaReceiptNumber: receiptNumber,
            reference: receiptNumber ?? payment.reference,
            fineEntryId: ledgerRow.id,
            updatedAt: new Date(),
          })
          .where(
            and(eq(payments.tenantId, tenantId), eq(payments.id, payment.id)),
          );

        await tx.insert(auditLogs).values({
          tenantId,
          actorId: payment.receivedByUserId ?? payment.userId,
          action: 'PAYMENT_MPESA_COMPLETED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          metadata: { receiptNumber, amountMinorUnits: payment.amountMinorUnits },
        });

        return { processed: true, status: 'COMPLETED' };
      }

      await tx
        .update(payments)
        .set({ status: 'FAILED', updatedAt: new Date() })
        .where(
          and(eq(payments.tenantId, tenantId), eq(payments.id, payment.id)),
        );

      return { processed: true, status: 'FAILED' };
    });
  }

  async listPayments(tenantId: string, userIdFilter?: string) {
    return this.database.withTenant(tenantId, (tx) =>
      tx
        .select()
        .from(payments)
        .where(
          userIdFilter
            ? and(
                eq(payments.tenantId, tenantId),
                eq(payments.userId, userIdFilter),
              )
            : eq(payments.tenantId, tenantId),
        )
        .orderBy(desc(payments.createdAt)),
    );
  }
}
