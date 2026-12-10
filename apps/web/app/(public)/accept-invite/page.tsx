"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ComonPlaceLogo } from "@/components/brand/comonplace-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";

interface ValidatedInvite {
  tenantId: string;
  tenantName: string;
  tenantSlug: string | null;
  email: string;
  fullName: string;
  role: string;
  expiresAt: string;
}

interface AcceptedInvite {
  userId: string;
  tenantId: string;
  tenantSlug: string | null;
  email: string;
  fullName: string;
  role: string;
}

function AcceptInviteForm() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenant") ?? "";
  const token = searchParams.get("token") ?? "";

  const [invite, setInvite] = useState<ValidatedInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<AcceptedInvite | null>(null);

  useEffect(() => {
    let active = true;
    async function validate() {
      if (!tenantId || !token) {
        setValidationError("Invalid or incomplete invitation link.");
        setLoading(false);
        return;
      }
      try {
        const res = await apiClient.get<ValidatedInvite>(
          ENDPOINTS.invitations.validate(tenantId, token),
        );
        if (active) setInvite(res);
      } catch (err) {
        if (active) {
          setValidationError(
            err instanceof ApiError
              ? err.message
              : "This invitation link is invalid or has expired.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void validate();
    return () => {
      active = false;
    };
  }, [tenantId, token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post<AcceptedInvite>(
        ENDPOINTS.invitations.accept,
        {
          tenantId,
          token,
          password,
          phone: phone.trim() || undefined,
        },
      );
      setAccepted(res);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : "Failed to activate your account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="flex flex-col items-center text-center mb-6 space-y-3">
        <ComonPlaceLogo variant="mark" size="lg" />
        <h1 className="font-serif text-2xl font-bold text-foreground">
          Activate Your Account
        </h1>
        <p className="text-sm text-muted-foreground">
          Set your password to join your library on ComonPlace.
        </p>
      </div>

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {loading
              ? "Verifying invitation..."
              : invite
                ? invite.tenantName
                : "Invitation Status"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && (
            <p className="text-sm text-muted-foreground">
              Checking your invitation link...
            </p>
          )}

          {!loading && validationError && (
            <div className="space-y-4">
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {validationError}
              </div>
              <Link
                href="/login"
                className="block text-center text-sm font-medium text-primary hover:underline"
              >
                Go to Sign In
              </Link>
            </div>
          )}

          {!loading && accepted && (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
              >
                Your {accepted.role} account for {invite?.tenantName} is now
                active.
              </div>
              <Link
                href={
                  accepted.tenantSlug
                    ? `/libraries/${accepted.tenantSlug}/login`
                    : "/login"
                }
                className="inline-flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Sign In to Your Library
              </Link>
            </div>
          )}

          {!loading && invite && !accepted && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-lg border border-border bg-background p-3 space-y-1 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">
                    {invite.fullName}
                  </span>
                  <Badge variant="primary">{invite.role}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{invite.email}</p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {submitError}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-password"
                  className="text-sm font-medium text-foreground"
                >
                  Create Password
                </label>
                <Input
                  id="invite-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-confirm"
                  className="text-sm font-medium text-foreground"
                >
                  Confirm Password
                </label>
                <Input
                  id="invite-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="invite-phone"
                  className="text-sm font-medium text-foreground"
                >
                  Phone Number (Optional)
                </label>
                <Input
                  id="invite-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+254712345678"
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Activating Account..." : "Activate Account"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-muted-foreground">
          Loading invitation...
        </div>
      }
    >
      <AcceptInviteForm />
    </Suspense>
  );
}
