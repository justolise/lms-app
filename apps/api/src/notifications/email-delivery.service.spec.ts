import { ServiceUnavailableException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmailDeliveryService } from './email-delivery.service.js';

vi.mock('nodemailer');

describe('EmailDeliveryService (NOT-1)', () => {
	let service: EmailDeliveryService;
	const originalEnv = process.env;

	beforeEach(() => {
		vi.resetModules();
		process.env = { ...originalEnv };
		service = new EmailDeliveryService();
	});

	afterEach(() => {
		process.env = originalEnv;
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('should log mock email in development when no email provider is configured', async () => {
		delete process.env.RESEND_API_KEY;
		delete process.env.SMTP_HOST;
		process.env.NODE_ENV = 'development';

		await expect(
			service.sendEmail('test@example.com', 'Subject', 'Body content'),
		).resolves.toBeUndefined();
	});

	it('should throw ServiceUnavailableException in production when no email provider is configured', async () => {
		delete process.env.RESEND_API_KEY;
		delete process.env.SMTP_HOST;
		process.env.NODE_ENV = 'production';

		await expect(
			service.sendEmail('test@example.com', 'Subject', 'Body content'),
		).rejects.toThrow(ServiceUnavailableException);
	});

	it('should send email via Resend HTTPS API when RESEND_API_KEY is configured', async () => {
		process.env.RESEND_API_KEY = 're_test_123';
		process.env.RESEND_FROM = 'ComPlace <noreply@complace.co.ke>';

		const fetchMock = vi.fn().mockResolvedValue({
			ok: true,
			status: 200,
			text: async () => '{"id":"email_123"}',
		});
		vi.stubGlobal('fetch', fetchMock);

		await service.sendEmail(
			'patron@example.com',
			'Hold Ready',
			'Your book is ready',
		);

		expect(fetchMock).toHaveBeenCalledWith('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: 'Bearer re_test_123',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				from: 'ComPlace <noreply@complace.co.ke>',
				to: ['patron@example.com'],
				subject: 'Hold Ready',
				text: 'Your book is ready',
			}),
		});
		expect(nodemailer.createTransport).not.toHaveBeenCalled();
	});

	it('should throw an error when Resend API returns a non-OK response', async () => {
		process.env.RESEND_API_KEY = 're_test_123';
		process.env.RESEND_FROM = 'noreply@complace.co.ke';

		const fetchMock = vi.fn().mockResolvedValue({
			ok: false,
			status: 403,
			statusText: 'Forbidden',
			text: async () => '{"message":"Domain not verified"}',
		});
		vi.stubGlobal('fetch', fetchMock);

		await expect(
			service.sendEmail('patron@example.com', 'Hold Ready', 'Body'),
		).rejects.toThrow('Resend email delivery failed (403)');
	});

	it('should send email using nodemailer when SMTP_HOST is configured', async () => {
		process.env.SMTP_HOST = 'smtp.example.com';
		process.env.SMTP_PORT = '587';
		process.env.SMTP_USER = 'user';
		process.env.SMTP_PASS = 'pass';
		process.env.SMTP_FROM = 'noreply@example.com';

		const sendMailMock = vi.fn().mockResolvedValue({ messageId: '123' });
		vi.mocked(nodemailer.createTransport).mockReturnValue({
			sendMail: sendMailMock,
		} as any);

		await service.sendEmail('patron@example.com', 'Hold Ready', 'Your book is ready');

		expect(nodemailer.createTransport).toHaveBeenCalledWith(
			expect.objectContaining({
				host: 'smtp.example.com',
				port: 587,
				auth: { user: 'user', pass: 'pass' },
			}),
		);
		expect(sendMailMock).toHaveBeenCalledWith({
			from: 'noreply@example.com',
			to: 'patron@example.com',
			subject: 'Hold Ready',
			text: 'Your book is ready',
		});
	});
});
