export interface SitePublicEnv {
  siteUrl: string;
  appUrl: string;
  apiUrl: string;
  contactEmail: string;
  supportEmail: string;
}

function normalizeUrl(value: string | undefined): string {
  return (value ?? "").trim().replace(/\/+$/, "");
}

function requireInProduction(name: string, value: string): string {
  if (!value && import.meta.env.VERCEL_ENV === "production") {
    throw new Error(
      `Missing required environment variable ${name} for production build.`,
    );
  }
  return value;
}

export function getSitePublicEnv(): SitePublicEnv {
  const siteUrl = normalizeUrl(import.meta.env.PUBLIC_SITE_URL);
  const appUrl = requireInProduction(
    "PUBLIC_APP_URL",
    normalizeUrl(import.meta.env.PUBLIC_APP_URL),
  );
  const apiUrl = requireInProduction(
    "PUBLIC_API_URL",
    normalizeUrl(import.meta.env.PUBLIC_API_URL),
  );
  const contactEmail = (import.meta.env.PUBLIC_CONTACT_EMAIL ?? "").trim();
  const supportEmail = (import.meta.env.PUBLIC_SUPPORT_EMAIL ?? "").trim();

  return {
    siteUrl,
    appUrl,
    apiUrl,
    contactEmail,
    supportEmail,
  };
}
