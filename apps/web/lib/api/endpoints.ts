/**
 * Centralised, typed API endpoint registry.
 *
 * ALL API paths in this codebase must be declared here.
 * No hardcoded "/api/v1/..." strings anywhere else — import from this file.
 *
 * Usage:
 *   import { ENDPOINTS } from '@/lib/api/endpoints';
 *   await apiClient.get(ENDPOINTS.catalogue.list);
 *   await apiClient.get(ENDPOINTS.catalogue.details('some-id'));
 *
 * Approved platform-scope: INFRA (centralised frontend API endpoint registry)
 */

export const ENDPOINTS = {
  // ─── Authentication (tenant) ──────────────────────────────────────────────
  auth: {
    login: "/api/v1/auth/login",
    selectMembership: "/api/v1/auth/select-membership",
    refresh: "/api/v1/auth/refresh",
    logout: "/api/v1/auth/logout",
    me: "/api/v1/auth/me",
    changePassword: "/api/v1/auth/change-password",
    forgotPassword: "/api/v1/auth/forgot-password",
    resetPassword: "/api/v1/auth/reset-password",
    sessions: "/api/v1/auth/sessions",
    session: (sessionId: string) => `/api/v1/auth/sessions/${sessionId}`,
  },

  // ─── User profile (authenticated user's own profile) ─────────────────────
  profile: {
    get: "/api/v1/profile",
    update: "/api/v1/profile",
    delete: "/api/v1/profile",
  },

  // ─── Admin (library tenant admin operations) ──────────────────────────────
  admin: {
    profile: "/api/v1/admin/profile",
    settings: "/api/v1/admin/settings",
  },

  // ─── Catalogue (CAT-1 to CAT-5) ───────────────────────────────────────────
  catalogue: {
    list: "/api/v1/catalogue",
    search: "/api/v1/catalogue/search",
    create: "/api/v1/catalogue",
    details: (id: string) => `/api/v1/catalogue/${id}`,
    update: (id: string) => `/api/v1/catalogue/${id}`,
    archive: (id: string) => `/api/v1/catalogue/${id}`,
    isbnLookup: "/api/v1/catalogue/isbn-lookup",
    copies: (bookId: string) => `/api/v1/catalogue/${bookId}/copies`,
    copyStatus: (bookId: string, copyId: string) =>
      `/api/v1/catalogue/${bookId}/copies/${copyId}/status`,
    withdrawCopy: (bookId: string, copyId: string) =>
      `/api/v1/catalogue/${bookId}/copies/${copyId}`,
  },

  // ─── Categories (CAT-5) ───────────────────────────────────────────────────
  categories: {
    list: "/api/v1/categories",
    create: "/api/v1/categories",
    update: (id: string) => `/api/v1/categories/${id}`,
    remove: (id: string) => `/api/v1/categories/${id}`,
  },

  // ─── Circulation (CIR-1 to CIR-6, CIR-9) ─────────────────────────────────
  circulation: {
    checkout: "/api/v1/circulation/checkout",
    return: "/api/v1/circulation/return",
    renew: (loanId: string) => `/api/v1/circulation/renew/${loanId}`,
    lostDamaged: "/api/v1/circulation/lost-damaged",
    loans: "/api/v1/circulation/loans",
    loan: (id: string) => `/api/v1/circulation/loans/${id}`,
  },

  // ─── Holds (HLD-1 to HLD-3) ───────────────────────────────────────────────
  holds: {
    list: "/api/v1/holds",
    create: "/api/v1/holds",
    cancel: (id: string) => `/api/v1/holds/${id}`,
    queue: (bookId: string) => `/api/v1/holds/queue/${bookId}`,
  },

  // ─── Fines (FIN-1 to FIN-3) ───────────────────────────────────────────────
  fines: {
    ledger: "/api/v1/fines/ledger",
    balance: (userId: string) => `/api/v1/fines/balance/${userId}`,
    payments: "/api/v1/fines/payments",
    manualPayment: "/api/v1/fines/payments/manual",
    mpesaStkPush: "/api/v1/fines/payments/mpesa/stk-push",
    waivers: "/api/v1/fines/waivers",
    receipt: (entryId: string) => `/api/v1/fines/receipts/${entryId}`,
  },

  // ─── Members (MEM-1, MEM-2, MEM-4) ───────────────────────────────────────
  members: {
    list: "/api/v1/members",
    create: "/api/v1/members",
    types: "/api/v1/members/types",
    get: (id: string) => `/api/v1/members/${id}`,
    update: (id: string) => `/api/v1/members/${id}`,
    loans: (id: string) => `/api/v1/members/${id}/loans`,
    fines: (id: string) => `/api/v1/members/${id}/fines`,
    enquiries: "/api/v1/members/enquiries",
    reviewEnquiry: (id: string) => `/api/v1/members/enquiries/${id}/review`,
  },

  // ─── Member types (MEM-2, CIR-4) ─────────────────────────────────────────
  memberTypes: {
    list: "/api/v1/member-types",
    get: (id: string) => `/api/v1/member-types/${id}`,
    create: "/api/v1/member-types",
    update: (id: string) => `/api/v1/member-types/${id}`,
    policies: (typeId: string) => `/api/v1/member-types/${typeId}/policies`,
    policy: (typeId: string, policyId: string) =>
      `/api/v1/member-types/${typeId}/policies/${policyId}`,
  },

  // ─── Users / staff (AUTH-4) ───────────────────────────────────────────────
  users: {
    list: "/api/v1/users",
    librarians: "/api/v1/users/librarians",
    get: (id: string) => `/api/v1/users/${id}`,
    update: (id: string) => `/api/v1/users/${id}`,
    promote: (id: string) => `/api/v1/users/${id}/promote`,
  },

  // ─── Reports ──────────────────────────────────────────────────────────────
  reports: {
    dashboard: "/api/v1/reports/dashboard",
    overview: "/api/v1/reports/overview",
    circulation: "/api/v1/reports/circulation",
    fines: "/api/v1/reports/fines",
    members: "/api/v1/reports/members",
  },

  // ─── Platform Super Admin (separate identity — NOT a tenant role) ─────────
  platform: {
    // Authentication
    login: "/api/v1/platform/auth/login",
    mfaVerify: "/api/v1/platform/auth/mfa/verify",
    refresh: "/api/v1/platform/auth/refresh",
    logout: "/api/v1/platform/auth/logout",
    me: "/api/v1/platform/auth/me",
    sessions: "/api/v1/platform/auth/sessions",
    session: (id: string) => `/api/v1/platform/auth/sessions/${id}`,

    // Tenant lifecycle management
    tenants: "/api/v1/platform/tenants",
    tenant: (id: string) => `/api/v1/platform/tenants/${id}`,
    tenantStatus: (id: string) => `/api/v1/platform/tenants/${id}/status`,
    tenantAdmins: (id: string) => `/api/v1/platform/tenants/${id}/admins`,
    tenantAdminInvite: (id: string) =>
      `/api/v1/platform/tenants/${id}/admins/invite`,
    tenantAdminResetPassword: (tenantId: string, adminId: string) =>
      `/api/v1/platform/tenants/${tenantId}/admins/${adminId}/reset-password`,

    // Platform monitoring & audit
    monitoringStats: "/api/v1/platform/monitoring/stats",
    auditLogs: "/api/v1/platform/audit-logs",
  },

  // ─── Health probes ────────────────────────────────────────────────────────
  health: {
    live: "/health/live",
    ready: "/health/ready",
  },

  // ─── Public (unauthenticated catalogue browsing) ──────────────────────────
  public: {
    libraries: "/api/v1/public/libraries",
    library: (slug: string) => `/api/v1/public/libraries/${slug}`,
    catalogue: (slug: string) => `/api/v1/public/libraries/${slug}/catalogue`,
    catalogueItem: (slug: string, id: string) =>
      `/api/v1/public/libraries/${slug}/catalogue/${id}`,
    membershipRequest: (slug: string) =>
      `/api/v1/public/libraries/${slug}/membership-requests`,
    // Legacy flat catalogue browse (no slug)
    browseCatalogue: "/api/v1/public/catalogue",
  },

  // ─── Invitations (email-based onboarding) ─────────────────────────────────
  invitations: {
    validate: (tenantId: string, token: string) =>
      `/api/v1/invitations/validate?tenant=${encodeURIComponent(tenantId)}&token=${encodeURIComponent(token)}`,
    accept: "/api/v1/invitations/accept",
    list: "/api/v1/invitations",
    create: "/api/v1/invitations",
    revoke: (id: string) => `/api/v1/invitations/${id}`,
  },

  // ─── Guardian Portal (parent/guardian & minor consent) ──────────────────
  guardians: {
    links: "/api/v1/guardians/links",
    revokeLink: (relationshipId: string) =>
      `/api/v1/guardians/links/${relationshipId}`,
    myMinors: "/api/v1/guardians/my-minors",
    minorLoans: (minorUserId: string) =>
      `/api/v1/guardians/my-minors/${minorUserId}/loans`,
  },
} as const;

// ─── Type helpers ──────────────────────────────────────────────────────────

/** Extract all static (non-function) endpoint strings from ENDPOINTS */
export type StaticEndpointPath = {
  [K in keyof typeof ENDPOINTS]: {
    [P in keyof (typeof ENDPOINTS)[K]]: (typeof ENDPOINTS)[K][P] extends string
      ? (typeof ENDPOINTS)[K][P]
      : never;
  }[keyof (typeof ENDPOINTS)[K]];
}[keyof typeof ENDPOINTS];
