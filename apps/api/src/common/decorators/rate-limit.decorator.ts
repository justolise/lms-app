import { Throttle } from '@nestjs/throttler';

import type { RateLimitOptions } from '../interfaces/rate-limit-options.interface.js';

/**
 * AUTH-5: Overrides the global API limit for sensitive authentication routes.
 */
export function RateLimit(options: RateLimitOptions) {
  return Throttle({
    default: {
      limit: options.limit,
      ttl: options.windowMs,
    },
  });
}
