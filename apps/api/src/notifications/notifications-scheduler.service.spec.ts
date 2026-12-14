import { describe, expect, it, vi } from 'vitest';
import { NotificationsSchedulerService } from './notifications-scheduler.service.js';

describe('NotificationsSchedulerService', () => {
  it('runs scan and dispatch for active tenants inside a session-pinned advisory lock', async () => {
    const activeTenants = [
      { id: 'tenant-1', name: 'Akonya Library' },
      { id: 'tenant-2', name: 'Greenfield Library' },
    ];

    const queryBuilder = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue(activeTenants),
    };

    const database = {
      db: {
        select: vi.fn().mockReturnValue(queryBuilder),
      },
      withAdvisoryLock: vi.fn(
        async (_lockId: number, cb: () => Promise<void>) => {
          await cb();
          return true;
        },
      ),
    } as any;

    const notificationsService = {
      scanLoanReminders: vi.fn().mockResolvedValue(undefined),
      dispatchPending: vi.fn().mockResolvedValue(undefined),
    } as any;

    const scheduler = new NotificationsSchedulerService(
      database,
      notificationsService,
    );

    await scheduler.runScheduledCycle();

    expect(database.withAdvisoryLock).toHaveBeenCalledWith(
      918273,
      expect.any(Function),
    );
    expect(notificationsService.scanLoanReminders).toHaveBeenCalledTimes(2);
    expect(notificationsService.dispatchPending).toHaveBeenCalledTimes(2);
    expect(notificationsService.scanLoanReminders).toHaveBeenCalledWith('tenant-1');
    expect(notificationsService.dispatchPending).toHaveBeenCalledWith('tenant-2');
  });

  it('skips tenant processing when advisory lock is held by another worker', async () => {
    const database = {
      db: { select: vi.fn() },
      withAdvisoryLock: vi.fn().mockResolvedValue(false),
    } as any;

    const notificationsService = {
      scanLoanReminders: vi.fn(),
      dispatchPending: vi.fn(),
    } as any;

    const scheduler = new NotificationsSchedulerService(
      database,
      notificationsService,
    );

    await scheduler.runScheduledCycle();

    expect(database.db.select).not.toHaveBeenCalled();
    expect(notificationsService.scanLoanReminders).not.toHaveBeenCalled();
    expect(notificationsService.dispatchPending).not.toHaveBeenCalled();
  });
});
