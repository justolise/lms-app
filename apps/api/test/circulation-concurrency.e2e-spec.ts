import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

config({ path: resolve(process.cwd(), '../../.env'), override: false });

describe('Circulation & Holds PostgreSQL Concurrency (e2e)', () => {
  let pool: Pool;
  let tenantId: string;
  let actorId: string;
  let memberAId: string;
  let memberBId: string;
  let itemId: string;
  let copyId: string;

  beforeAll(async () => {
    const connectionString =
      process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required for concurrency e2e tests');
    }

    pool = new Pool({ connectionString, max: 5 });
    const client = await pool.connect();
    try {
      const tRes = await client.query<{ id: string }>(
        `INSERT INTO tenants (name, library_code) VALUES ($1, $2) RETURNING id`,
        ['Concurrency Test Library', `CONC-${randomUUID().slice(0, 8)}`],
      );
      tenantId = tRes.rows[0].id;

      await client.query(`SELECT set_config('app.tenant_id', $1, false)`, [
        tenantId,
      ]);

      const uRes = await client.query<{ id: string }>(
        `INSERT INTO users (tenant_id, full_name, email, password_hash, role)
         VALUES ($1, 'Actor', $2, 'hash', 'LIBRARIAN'),
                ($1, 'Member A', $3, 'hash', 'MEMBER'),
                ($1, 'Member B', $4, 'hash', 'MEMBER')
         RETURNING id`,
        [
          tenantId,
          `actor-${randomUUID()}@test.local`,
          `mema-${randomUUID()}@test.local`,
          `memb-${randomUUID()}@test.local`,
        ],
      );
      actorId = uRes.rows[0].id;
      memberAId = uRes.rows[1].id;
      memberBId = uRes.rows[2].id;

      const catRes = await client.query<{ id: string }>(
        `INSERT INTO catalogue_items (tenant_id, title, created_by)
         VALUES ($1, 'Concurrency Book', $2) RETURNING id`,
        [tenantId, actorId],
      );
      itemId = catRes.rows[0].id;

      const copyRes = await client.query<{ id: string }>(
        `INSERT INTO copies (tenant_id, catalogue_item_id, barcode, status)
         VALUES ($1, $2, $3, 'AVAILABLE') RETURNING id`,
        [tenantId, itemId, `BC-${randomUUID().slice(0, 8)}`],
      );
      copyId = copyRes.rows[0].id;
    } finally {
      client.release();
    }
  });

  afterAll(async () => {
    if (pool && tenantId) {
      await pool.query(`DELETE FROM tenants WHERE id = $1`, [tenantId]);
      await pool.end();
    }
  });

  it('prevents double checkout of the same copy under concurrent FOR UPDATE transactions', async () => {
    const attemptCheckout = async (userId: string) => {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query(`SELECT set_config('app.tenant_id', $1, true)`, [
          tenantId,
        ]);
        const { rows } = await c.query<{ status: string }>(
          `SELECT status FROM copies WHERE tenant_id = $1 AND id = $2 FOR UPDATE`,
          [tenantId, copyId],
        );
        if (rows[0]?.status !== 'AVAILABLE') {
          throw new Error('COPY_NOT_AVAILABLE');
        }
        await c.query(
          `INSERT INTO loans (tenant_id, user_id, copy_id, catalogue_item_id, loan_duration_days, due_at, checked_out_by)
           VALUES ($1, $2, $3, $4, 14, now() + interval '14 days', $5)`,
          [tenantId, userId, copyId, itemId, actorId],
        );
        await c.query(
          `UPDATE copies SET status = 'ON_LOAN' WHERE tenant_id = $1 AND id = $2`,
          [tenantId, copyId],
        );
        await c.query('COMMIT');
        return 'OK';
      } catch (err) {
        await c.query('ROLLBACK');
        throw err;
      } finally {
        c.release();
      }
    };

    const results = await Promise.allSettled([
      attemptCheckout(memberAId),
      attemptCheckout(memberBId),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });
});
