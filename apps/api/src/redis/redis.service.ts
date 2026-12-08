import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Redis } from 'ioredis';

export interface ThrottlerCounter {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

const INCREMENT_THROTTLER_SCRIPT = `
  local ttl = tonumber(ARGV[1])
  local limit = tonumber(ARGV[2])
  local blockDuration = tonumber(ARGV[3])
  local member = ARGV[4]

  local blockedTtl = redis.call('PTTL', KEYS[2])
  if blockedTtl > 0 then
    local count = redis.call('ZCARD', KEYS[1])
    return { count + 1, 0, 1, math.ceil(blockedTtl / 1000) }
  end

  local time = redis.call('TIME')
  local now = (tonumber(time[1]) * 1000) + math.floor(tonumber(time[2]) / 1000)

  redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - ttl)
  local count = redis.call('ZCARD', KEYS[1])

  if count >= limit then
    local first = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
    local timeToExpire = ttl
    if first[2] then
      timeToExpire = math.max(0, math.ceil((tonumber(first[2]) + ttl - now) / 1000))
    end

    if blockDuration > 0 then
      redis.call('SET', KEYS[2], '1', 'PX', blockDuration)
      return { count + 1, timeToExpire, 1, math.ceil(blockDuration / 1000) }
    end

    return { count + 1, timeToExpire, 1, timeToExpire }
  end

  redis.call('ZADD', KEYS[1], now, member)
  redis.call('PEXPIRE', KEYS[1], ttl)

  local first = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  local timeToExpire = ttl
  if first[2] then
    timeToExpire = math.max(0, math.ceil((tonumber(first[2]) + ttl - now) / 1000))
  end

  return { count + 1, timeToExpire, 0, 0 }
`;

export interface RateLimitCounter {
  count: number;
  ttlMs: number;
}

const INCREMENT_RATE_LIMIT_SCRIPT = `
  local current = redis.call('INCR', KEYS[1])

  if current == 1 then
    redis.call('PEXPIRE', KEYS[1], ARGV[1])
  end

  local ttl = redis.call('PTTL', KEYS[1])

  return { current, ttl }
`;

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  private isConnected = false;

  constructor() {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error('REDIS_URL is required');
    }

    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      connectTimeout: 3000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => {
        if (times > 3) {
          return null;
        }

        return Math.min(times * 250, 1000);
      },
    });

    this.client.on('error', (error: Error) => {
      this.isConnected = false;
      this.logger.error(`Redis connection error: ${error.message}`);
    });

    this.client.on('connect', () => {
      this.isConnected = true;
    });
  }

  async onModuleInit(): Promise<void> {
    const isStrict = process.env.REDIS_STRICT_STARTUP === 'true';

    try {
      await this.client.connect();
      const response = await this.client.ping();

      if (response !== 'PONG') {
        throw new Error('Redis health check failed');
      }

      this.isConnected = true;
      this.logger.log('Redis connection established');
    } catch (err) {
      this.isConnected = false;

      if (isStrict) {
        throw err;
      }

      this.logger.warn(
        `Redis is unavailable at startup (${(err as Error).message}). Operating in degraded/cache-bypassed mode.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.status === 'ready') {
      await this.client.quit();
      return;
    }

    this.client.disconnect();
  }

  get isReady(): boolean {
    return this.client.status === 'ready' || this.isConnected;
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async incrementRateLimit(
    key: string,
    windowMs: number,
  ): Promise<RateLimitCounter> {
    if (!Number.isInteger(windowMs) || windowMs <= 0) {
      throw new Error('Rate limit window must be a positive integer');
    }

    const result = (await this.client.eval(
      INCREMENT_RATE_LIMIT_SCRIPT,
      1,
      key,
      String(windowMs),
    )) as [number, number];

    return {
      count: Number(result[0]),
      ttlMs: Math.max(0, Number(result[1])),
    };
  }

  async incrementThrottler(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerCounter> {
    if (!Number.isInteger(ttl) || ttl <= 0) {
      throw new Error('Throttler TTL must be a positive integer');
    }
    if (!Number.isInteger(limit) || limit < 0) {
      throw new Error('Throttler limit must be a non-negative integer');
    }
    if (!Number.isInteger(blockDuration) || blockDuration < 0) {
      throw new Error('Throttler block duration must be a non-negative integer');
    }

    const redisKey = `throttler:${throttlerName}:${key}`;
    const result = (await this.client.eval(
      INCREMENT_THROTTLER_SCRIPT,
      2,
      `${redisKey}:hits`,
      `${redisKey}:blocked`,
      String(ttl),
      String(limit),
      String(blockDuration),
      randomUUID(),
    )) as [number, number, number, number];

    return {
      totalHits: Number(result[0]),
      timeToExpire: Math.max(0, Number(result[1])),
      isBlocked: Number(result[2]) === 1,
      timeToBlockExpire: Math.max(0, Number(result[3])),
    };
  }

  // ─── Generic Caching API ────────────────────────────────────

  async get<T>(key: string): Promise<T | null> {
    if (!this.isReady) {
      return null;
    }

    try {
      const raw = await this.client.get(key);
      if (!raw) {
        return null;
      }

      try {
        return JSON.parse(raw) as T;
      } catch {
        return raw as unknown as T;
      }
    } catch (err) {
      this.logger.warn(`Redis get failed for key "${key}": ${(err as Error).message}`);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (!this.isReady) {
      return;
    }

    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);

      if (ttlSeconds && ttlSeconds > 0) {
        await this.client.set(key, serialized, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (err) {
      this.logger.warn(`Redis set failed for key "${key}": ${(err as Error).message}`);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isReady) {
      return;
    }

    try {
      await this.client.del(key);
    } catch (err) {
      this.logger.warn(`Redis del failed for key "${key}": ${(err as Error).message}`);
    }
  }

  async delByPattern(pattern: string): Promise<void> {
    let cursor = '0';
    do {
      const [nextCursor, keys] = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } while (cursor !== '0');
  }

  async has(key: string): Promise<boolean> {
    const exists = await this.client.exists(key);
    return exists === 1;
  }
}
