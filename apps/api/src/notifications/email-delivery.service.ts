import {
	Injectable,
	Logger,
	ServiceUnavailableException,
} from '@nestjs/common';
import nodemailer from 'nodemailer';

const RESEND_API_URL = 'https://api.resend.com/emails';

@Injectable()
export class EmailDeliveryService {
	private readonly logger = new Logger(EmailDeliveryService.name);

	async sendEmail(to: string, subject: string, body: string): Promise<void> {
		const resendApiKey = process.env.RESEND_API_KEY?.trim();
		const smtpHost = process.env.SMTP_HOST?.trim();
		const from =
			process.env.RESEND_FROM?.trim() ||
			process.env.SMTP_FROM?.trim() ||
			'noreply@lms.local';

		if (resendApiKey) {
			const response = await fetch(RESEND_API_URL, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${resendApiKey}`,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					from,
					to: [to],
					subject,
					text: body,
				}),
			});

			if (!response.ok) {
				const errorBody = await response.text().catch(() => '');
				throw new Error(
					`Resend email delivery failed (${response.status}): ${errorBody || response.statusText}`,
				);
			}

			this.logger.log(`Email sent via Resend to ${to}: ${subject}`);
			return;
		}

		if (!smtpHost) {
			if (process.env.NODE_ENV !== 'production') {
				this.logger.warn(
					`[DEV EMAIL] to=${to} subject="${subject}" body="${body}"`,
				);
				return;
			}
			throw new ServiceUnavailableException(
				'Email delivery provider is not configured',
			);
		}

		const transporter = nodemailer.createTransport({
			host: smtpHost,
			port: Number(process.env.SMTP_PORT ?? 587),
			secure: process.env.SMTP_SECURE === 'true',
			auth:
				process.env.SMTP_USER && process.env.SMTP_PASS
					? {
							user: process.env.SMTP_USER,
							pass: process.env.SMTP_PASS,
						}
					: undefined,
		});

		await transporter.sendMail({ from, to, subject, text: body });

		this.logger.log(`Email sent to ${to}: ${subject}`);
	}
}
