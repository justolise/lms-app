export interface SiteSocialLinks {
  twitter: string;
  linkedin: string;
  github: string;
}

export interface SitePublicEnv {
  siteUrl: string;
  appUrl: string;
  apiUrl: string;
  contactEmail: string;
  supportEmail: string;
  socials: SiteSocialLinks;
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

  const socials: SiteSocialLinks = {
    twitter: normalizeUrl(import.meta.env.PUBLIC_SOCIAL_TWITTER),
    linkedin: normalizeUrl(import.meta.env.PUBLIC_SOCIAL_LINKEDIN),
    github: normalizeUrl(import.meta.env.PUBLIC_SOCIAL_GITHUB),
  };

  return {
    siteUrl,
    appUrl,
    apiUrl,
    contactEmail,
    supportEmail,
    socials,
  };
}
