/**
 * AUTH-5: Rate limiting configurations for authentication endpoints.
 * Limits are per client IP and override the global API rate limit.
 */
export const AUTH_RATE_LIMITS = {
  login: { limit: 5, windowMs: 60_000 },
  selectMembership: { limit: 10, windowMs: 60_000 },
  refresh: { limit: 20, windowMs: 60_000 },
  forgotPassword: { limit: 3, windowMs: 60_000 },
  resetPassword: { limit: 5, windowMs: 60_000 },
  changePassword: { limit: 5, windowMs: 60_000 },
} as const;
