export interface ProvisionedAdminResult {
  userId: string;
  tenantId: string;
  email: string;
  fullName: string;
  temporaryPassword: string;
  mustChangePassword: true;
  onboardingEmailSent: boolean;
}
