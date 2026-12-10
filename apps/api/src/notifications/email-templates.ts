export interface EmailTemplateContent {
  subject: string;
  body: string;
}

export function getFrontendBaseUrl(): string {
  return (process.env.FRONTEND_URL || 'http://localhost:3001').replace(
    /\/+$/,
    '',
  );
}

export function buildLibraryLoginUrl(tenantSlug?: string | null): string {
  const base = getFrontendBaseUrl();
  return tenantSlug
    ? `${base}/libraries/${tenantSlug}/login`
    : `${base}/login`;
}

export function buildAcceptInviteUrl(
  tenantId: string,
  rawToken: string,
): string {
  const base = getFrontendBaseUrl();
  return `${base}/accept-invite?tenant=${encodeURIComponent(
    tenantId,
  )}&token=${encodeURIComponent(rawToken)}`;
}

export const EMAIL_TEMPLATES = {
  invitation(params: {
    recipientName: string;
    libraryName: string;
    role: string;
    inviteUrl: string;
    ttlHours: number;
  }): EmailTemplateContent {
    return {
      subject: `Invitation to join ${params.libraryName} on ComPlace`,
      body: [
        `Hello ${params.recipientName},`,
        '',
        `You have been invited to join ${params.libraryName} on ComPlace as ${params.role}.`,
        '',
        'Use this single-use link to activate your account and set your password:',
        params.inviteUrl,
        '',
        `This invitation expires in ${params.ttlHours} hours.`,
        'If you did not expect this invitation, you can safely ignore this email.',
      ].join('\n'),
    };
  },

  accountActivated(params: {
    recipientName: string;
    libraryName: string;
    role: string;
    loginUrl: string;
  }): EmailTemplateContent {
    return {
      subject: `Your ${params.libraryName} ComPlace account is active`,
      body: [
        `Hello ${params.recipientName},`,
        '',
        `Your ${params.role} account for ${params.libraryName} is now active.`,
        `Sign in here: ${params.loginUrl}`,
      ].join('\n'),
    };
  },

  tenantAdminProvisioned(params: {
    recipientName: string;
    libraryName: string;
    email: string;
    loginUrl: string;
  }): EmailTemplateContent {
    return {
      subject: `Your ${params.libraryName} Library Admin Account`,
      body: [
        `Hello ${params.recipientName},`,
        '',
        `Your Library Administrator account for ${params.libraryName} on ComPlace has been created.`,
        '',
        `Login URL: ${params.loginUrl}`,
        `Email: ${params.email}`,
        '',
        'Obtain your initial credentials from your ComPlace Platform Administrator. For security, you will be required to change your password on your first sign-in.',
      ].join('\n'),
    };
  },

  passwordChanged(params: { recipientName?: string | null }): EmailTemplateContent {
    return {
      subject: 'Your ComPlace password was changed',
      body: [
        `Hello ${params.recipientName || 'User'},`,
        '',
        'Your ComPlace account password was recently changed.',
        'If you did not make this change, please contact your library administrator immediately.',
      ].join('\n'),
    };
  },
};
