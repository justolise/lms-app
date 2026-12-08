/**
 * AUTH-5: Per-route rate-limit configuration. These values override
 * the global API limit configured in AppModule.
 */
export interface RateLimitOptions {
  /** Maximum requests allowed in the window. */
  limit: number;
  /** Sliding-window duration in milliseconds. */
  windowMs: number;
}
