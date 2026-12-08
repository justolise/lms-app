import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const libraryDomainStatusEnum = pgEnum('library_domain_status', [
  'PENDING_DNS',
  'ACTIVE',
  'DISABLED',
]);

// Platform-level hostname registry; tenant ownership is enforced by the SQL FK.
export const libraryDomains = pgTable(
  'library_domains',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id').notNull(),
    hostname: varchar('hostname', { length: 253 }).notNull(),
    status: libraryDomainStatusEnum('status').notNull().default('PENDING_DNS'),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('library_domains_hostname_unique').on(table.hostname),
    uniqueIndex('library_domains_tenant_unique').on(table.tenantId),
    index('library_domains_status_idx').on(table.status),
  ],
);
