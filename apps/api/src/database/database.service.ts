import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';
import { libraryDomains } from './library-domains.schema.js';

const fullSchema = { ...schema, libraryDomains };

export type DatabaseTransaction = Parameters<
  Parameters<NodePgDatabase<typeof fullSchema>['transaction']>[0]
>[0];

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;
  readonly db: NodePgDatabase<typeof fullSchema>;

  constructor() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL is missing from the environment');
    }

    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });

    this.db = drizzle(this.pool, { schema: fullSchema });
  }

  async withTenant<T>(
    tenantId: string,
    callback: (tx: DatabaseTransaction) => Promise<T>,
  ): Promise<T> {
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(tenantId)) {
      throw new Error('Invalid tenant ID: expected a UUID');
    }

    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT set_config('app.tenant_id', ${tenantId}, true)`,
      );

      return callback(tx);
    });
  }

  /**
   * Acquires and releases a session-level PostgreSQL advisory lock on a single
   * checked-out PoolClient so pooled connections never leak or mismatch locks.
   */
  async withAdvisoryLock(
    lockId: number,
    callback: () => Promise<void>,
  ): Promise<boolean> {
    const client = await this.pool.connect();
    let hasLock = false;
    let releaseWithError = false;
    try {
      const res = await client.query<{ locked: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS locked',
        [lockId],
      );
      hasLock = res.rows[0]?.locked === true;
      if (!hasLock) {
        return false;
      }
      await callback();
      return true;
    } finally {
      if (hasLock) {
        try {
          await client.query('SELECT pg_advisory_unlock($1)', [lockId]);
        } catch {
          releaseWithError = true;
        }
      }
      client.release(releaseWithError);
    }
  }

  async onModuleInit(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
