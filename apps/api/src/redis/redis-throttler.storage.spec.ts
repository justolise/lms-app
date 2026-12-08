import { ServiceUnavailableException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RedisService } from './redis.service.js';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

describe('RedisThrottlerStorage', () => {
  const redisService = {
    incrementThrottler: vi.fn(),
  };

  let storage: RedisThrottlerStorage;

  beforeEach(() => {
    vi.clearAllMocks();
    redisService.incrementThrottler.mockResolvedValue({
      totalHits: 3,
      timeToExpire: 42,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
    storage = new RedisThrottlerStorage(redisService as unknown as RedisService);
  });

  it('delegates increments to shared Redis storage', async () => {
    const result = await storage.increment('hashed-key', 60_000, 10, 0, 'default');

    expect(redisService.incrementThrottler).toHaveBeenCalledWith(
      'hashed-key',
      60_000,
      10,
      0,
      'default',
    );
    expect(result).toEqual({
      totalHits: 3,
      timeToExpire: 42,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  });

  it('fails closed with HTTP 503 when Redis is unavailable', async () => {
    redisService.incrementThrottler.mockRejectedValue(
      new Error('Redis connection refused'),
    );

    await expect(
      storage.increment('hashed-key', 60_000, 10, 0, 'default'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
