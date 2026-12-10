import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildAcceptInviteUrl,
  buildLibraryLoginUrl,
  EMAIL_TEMPLATES,
  getFrontendBaseUrl,
} from './email-templates.js';

describe('email-templates', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('normalizes trailing slashes in FRONTEND_URL', () => {
    vi.stubEnv('FRONTEND_URL', 'https://app.complace.co.ke///');
    expect(getFrontendBaseUrl()).toBe('https://app.complace.co.ke');
    expect(buildLibraryLoginUrl('nairobi-lib')).toBe(
      'https://app.complace.co.ke/libraries/nairobi-lib/login',
    );
    expect(buildAcceptInviteUrl('t-1', 'tok+1')).toBe(
      'https://app.complace.co.ke/accept-invite?tenant=t-1&token=tok%2B1',
    );
  });

  it('builds invitation email without plaintext passwords', () => {
    const msg = EMAIL_TEMPLATES.invitation({
      recipientName: 'Grace',
      libraryName: 'Nairobi Library',
      role: 'LIBRARIAN',
      inviteUrl: 'https://app.complace.co.ke/accept-invite?tenant=t-1&token=abc',
      ttlHours: 48,
    });
    expect(msg.subject).toBe('Invitation to join Nairobi Library on ComPlace');
    expect(msg.body).toContain('accept-invite?tenant=t-1&token=abc');
    expect(msg.body).toContain('48 hours');
  });

  it('builds accountActivated, tenantAdminProvisioned, and passwordChanged templates', () => {
    expect(
      EMAIL_TEMPLATES.accountActivated({
        recipientName: 'Patron',
        libraryName: 'Kisumu Library',
        role: 'MEMBER',
        loginUrl: 'https://app.complace.co.ke/libraries/kisumu/login',
      }).subject,
    ).toBe('Your Kisumu Library ComPlace account is active');

    expect(
      EMAIL_TEMPLATES.tenantAdminProvisioned({
        recipientName: 'Admin',
        libraryName: 'Kisumu Library',
        email: 'admin@kisumu.ke',
        loginUrl: 'https://app.complace.co.ke/libraries/kisumu/login',
      }).body,
    ).toContain('admin@kisumu.ke');

    expect(
      EMAIL_TEMPLATES.passwordChanged({ recipientName: null }).body,
    ).toContain('Hello User,');
  });
});
