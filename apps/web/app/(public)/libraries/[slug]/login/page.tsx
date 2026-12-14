"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { ENDPOINTS } from "@/lib/api/endpoints";

function TenantLoginContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [libraryName, setLibraryName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    fetch(ENDPOINTS.public.library(slug))
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        if (data?.name) setLibraryName(data.name);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        <Spinner size="lg" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 sm:p-8 text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Library Not Found
          </h1>
          <p className="text-sm text-muted-foreground">
            This library is not registered or is currently inactive on ComPlace.
          </p>
          <Link href="/browse" className="block">
            <Button variant="primary" className="w-full">
              Browse Active Libraries
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1.5">
          <span className="text-xs font-mono font-bold text-primary uppercase">
            {slug}
          </span>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground">
            {libraryName || "Library Sign In"}
          </h1>
          <p className="text-xs text-muted-foreground">
            Sign in with your {libraryName || slug} library credentials.
          </p>
        </div>

        <LoginForm tenantSlug={slug} />

        <div className="text-center">
          <Link
            href={`/libraries/${slug}`}
            className="text-xs font-medium text-primary hover:underline"
          >
            &larr; Back to {libraryName || "Library Portal"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TenantLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center p-8">
          <Spinner size="lg" />
        </div>
      }
    >
      <TenantLoginContent />
    </Suspense>
  );
}
