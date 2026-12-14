"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

interface WorkspaceErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Localized Workspace Error Boundary
 *
 * Isolates page errors inside the authenticated library workspace without
 * crashing the sidebar or top navigation.
 */
export default function WorkspaceError({ error, reset }: WorkspaceErrorProps) {
  useEffect(() => {
    console.error("[Workspace Error Isolated]:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-16 px-4 text-center space-y-6">
      <div className="w-12 h-12 rounded-full bg-danger/10 text-danger mx-auto flex items-center justify-center font-bold text-xl">
        !
      </div>

      <div className="space-y-2">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Workspace Section Unavailable
        </h1>
        <p className="text-xs text-muted-foreground">
          We encountered an unexpected issue loading this view. Other workspace
          tools remain accessible from the navigation menu.
        </p>
      </div>

      {error.digest && (
        <div className="text-[11px] font-mono text-muted-foreground bg-surface-muted p-2 rounded border border-border">
          Reference ID: {error.digest}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 justify-center">
        <Button variant="primary" onClick={() => reset()} className="text-xs">
          Try Again
        </Button>
        <Link href="/dashboard">
          <Button variant="outline" className="text-xs w-full sm:w-auto">
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
