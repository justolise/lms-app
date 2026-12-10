import { BadRequestException, type Logger, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { tenants } from '../../database/schema.js';
import type { EmailDeliveryService } from '../../notifications/email-delivery.service.js';
import type { EmailTemplateContent } from '../../notifications/email-templates.js';

export interface ActiveTenantSummary {
  id: string;
  name: string;
  slug: string | null;
  status: string;
}

export async function requireActiveTenant(
  db: NodePgDatabase<Record<string, unknown>>,
  tenantId: string,
  suspendedMessage = 'Tenant is suspended',
): Promise<ActiveTenantSummary> {
  const [tenant] = await db
    .select({
      id: tenants.id,
      name: tenants.name,
      slug: tenants.slug,
      status: tenants.status,
    })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);

  if (!tenant) {
    throw new NotFoundException(`Tenant with id "${tenantId}" not found`);
  }

  if (tenant.status !== 'ACTIVE') {
    throw new BadRequestException(suspendedMessage);
  }

  return tenant;
}

export async function sendEmailSafely(
  emailDeliveryService: EmailDeliveryService | undefined,
  logger: Logger,
  to: string,
  content: EmailTemplateContent,
  contextLabel = 'email',
): Promise<boolean> {
  if (!emailDeliveryService) {
    return false;
  }

  try {
    await emailDeliveryService.sendEmail(to, content.subject, content.body);
    return true;
  } catch (err) {
    logger.warn(
      `Failed to send ${contextLabel} to ${to}: ${(err as Error).message}`,
    );
    return false;
  }
}
