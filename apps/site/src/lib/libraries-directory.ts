export interface PublicLibrary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  address?: string | null;
  status?: string;
}

/**
 * Normalizes and filters the response payload from `/api/v1/public/libraries`.
 * Ensures only entries with a valid name and slug (and active status if provided)
 * are rendered in the public directory.
 */
export function normalizePublicLibraries(payload: unknown): PublicLibrary[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        "libraries" in payload &&
        Array.isArray((payload as { libraries?: unknown }).libraries)
      ? (payload as { libraries: unknown[] }).libraries
      : payload &&
          typeof payload === "object" &&
          "items" in payload &&
          Array.isArray((payload as { items?: unknown }).items)
        ? (payload as { items: unknown[] }).items
        : [];

  return rawList.filter((item): item is PublicLibrary => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.name !== "string" ||
      !candidate.name.trim() ||
      typeof candidate.slug !== "string" ||
      !candidate.slug.trim()
    ) {
      return false;
    }
    if (
      typeof candidate.status === "string" &&
      candidate.status.toUpperCase() !== "ACTIVE"
    ) {
      return false;
    }
    return true;
  });
}

export function buildLibraryPortalHref(appUrl: string, slug: string): string {
  const base = appUrl.trim().replace(/\/+$/, "");
  const cleanSlug = encodeURIComponent(slug.trim());
  return base ? `${base}/libraries/${cleanSlug}` : `/libraries/${cleanSlug}`;
}
