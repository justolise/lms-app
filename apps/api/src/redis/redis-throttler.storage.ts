import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';

import { RedisService } from './redis.service.js';

/**
 * AUTH-5: Shared Redis storage for NestJS throttling.
 * Redis Lua performs sliding-window pruning, counting and insertion atomically.
 */
@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
  constructor(private readonly redisService: RedisService) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ) {
    try {
      return await this.redisService.incrementThrottler(
        key,
        ttl,
        limit,
        blockDuration,
        throttlerName,
      );
    } catch {
      // Rate limiting is a security control; do not bypass it when Redis is down.
      throw new ServiceUnavailableException(
        'Request rate limiting is temporarily unavailable',
      );
    }
  }
}
