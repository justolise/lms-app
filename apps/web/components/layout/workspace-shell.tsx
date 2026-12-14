"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { resolveTenantSlugFromHost } from "@/lib/tenant-routing";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { MoreMenuDrawer } from "./more-menu-drawer";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ slug?: string }>();
  const routeSlug = params?.slug;

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      if (routeSlug) {
        router.replace(`/libraries/${routeSlug}/login`);
      } else {
        router.replace("/login");
      }
      return;
    }

    const hostSlug =
      typeof window !== "undefined"
        ? resolveTenantSlugFromHost(
            window.location.hostname,
            process.env.NEXT_PUBLIC_ROOT_DOMAIN || "",
          )
        : null;

    // Never allow a session from another library on a tenant subdomain
    if (hostSlug && user?.tenantSlug && hostSlug !== user.tenantSlug) {
      router.replace("/library-not-found");
      return;
    }

    // Tenant Isolation Enforcement:
    // Never silently switch tenants based on a mismatched /libraries/[slug]/workspace/* route
    if (routeSlug && user?.tenantSlug && routeSlug !== user.tenantSlug) {
      router.replace("/library-not-found");
      return;
    }

    // Root workspace redirect:
    // If accessing legacy root route (/dashboard, /circulation, etc.), redirect to /libraries/[slug]/workspace/...
    if (!routeSlug && user?.tenantSlug) {
      const targetPath = `/libraries/${user.tenantSlug}/workspace${pathname}`;
      router.replace(targetPath);
    }
  }, [
    isLoading,
    isAuthenticated,
    routeSlug,
    user?.tenantSlug,
    pathname,
    router,
  ]);

  // If user tenant mismatch or unauthenticated, return loading shell
  if (routeSlug && user?.tenantSlug && routeSlug !== user.tenantSlug) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center space-y-2">
          <p className="text-sm font-medium">
            Switching to your authorized library workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop & Tablet Sidebar */}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
      />

      {/* Main Column */}
      <div className="flex flex-1 flex-col h-dvh min-w-0 overflow-hidden">
        {/* Topbar — breadcrumbs, page title, search, user controls */}
        <Topbar onMenuToggle={() => setMoreMenuOpen(true)} />

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav onMoreClick={() => setMoreMenuOpen(true)} />

        {/* Mobile "More" Drawer */}
        <MoreMenuDrawer
          isOpen={moreMenuOpen}
          onClose={() => setMoreMenuOpen(false)}
        />
      </div>
    </div>
  );
}
