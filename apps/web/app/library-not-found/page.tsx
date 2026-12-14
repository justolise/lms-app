import Link from "next/link";
import { ComonPlaceLogo } from "@/components/brand/comonplace-logo";
import { Button } from "@/components/ui/button";

export default function LibraryNotFoundPage() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm space-y-6">
        <div className="flex justify-center">
          <ComonPlaceLogo variant="mark" size="lg" />
        </div>

        <div className="space-y-2">
          <span className="inline-block rounded-full bg-danger/10 px-3 py-1 text-xs font-semibold text-danger">
            404 — Library Not Found
          </span>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Library Workspace Not Registered
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This library subdomain is not registered or is currently inactive on
            ComPlace. Check the address or browse active libraries.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link href="/browse">
            <Button variant="primary" className="w-full sm:w-auto">
              Browse Libraries
            </Button>
          </Link>
          {siteUrl && (
            <a href={siteUrl}>
              <Button variant="outline" className="w-full sm:w-auto">
                ComPlace Home
              </Button>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

