"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/feedback/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";

interface LinkedMinor {
  relationshipId: string;
  minorUserId: string;
  fullName: string;
  email: string | null;
  relationship: string;
  consentScope: "BORROWING_AND_HISTORY" | "MEMBERSHIP_ONLY" | null;
  verifiedAt: string | null;
}

interface MinorLoan {
  loanId: string;
  title: string;
  barcode: string;
  status: string;
  checkedOutAt: string;
  dueAt: string;
  returnedAt: string | null;
  fineMinorUnits: number;
}

export default function GuardianPortalPage() {
  const { role, isLoading: authLoading } = useAuth();
  const [minors, setMinors] = useState<LinkedMinor[]>([]);
  const [selectedMinor, setSelectedMinor] = useState<LinkedMinor | null>(null);
  const [loans, setLoans] = useState<MinorLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loansLoading, setLoansLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (role !== "PARENT") {
      setLoading(false);
      return;
    }
    let active = true;
    async function loadMinors() {
      try {
        const res = await apiClient.get<LinkedMinor[]>(
          ENDPOINTS.guardians.myMinors,
        );
        if (active) setMinors(res || []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load linked minor accounts.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadMinors();
    return () => {
      active = false;
    };
  }, [authLoading, role]);

  if (!authLoading && role !== "PARENT") {
    return (
      <div className="mx-auto max-w-md py-16 text-center space-y-3">
        <h1 className="text-xl font-bold text-foreground">
          Guardian Portal Restricted
        </h1>
        <p className="text-sm text-muted-foreground">
          This portal is only available to verified parent/guardian accounts.
        </p>
      </div>
    );
  }

  async function handleViewLoans(minor: LinkedMinor) {
    setSelectedMinor(minor);
    setError(null);
    setLoans([]);
    if (minor.consentScope !== "BORROWING_AND_HISTORY") {
      return;
    }
    setLoansLoading(true);
    try {
      const res = await apiClient.get<MinorLoan[]>(
        ENDPOINTS.guardians.minorLoans(minor.minorUserId),
      );
      setLoans(res || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load borrowing history.",
      );
    } finally {
      setLoansLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-foreground">
          Guardian Portal
        </h1>
        <p className="text-sm text-muted-foreground">
          View verified minor memberships and authorized borrowing records.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Card className="bg-surface border-border">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Linked Minors
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-xs text-muted-foreground">Loading...</p>
          ) : minors.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No verified minor accounts are currently linked to your profile.
            </p>
          ) : (
            <div className="space-y-3">
              {minors.map((minor) => (
                <div
                  key={minor.relationshipId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {minor.fullName}
                      </span>
                      <Badge variant="primary">{minor.relationship}</Badge>
                      <Badge variant="muted">
                        {minor.consentScope ?? "NO_CONSENT"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {minor.email || "No email"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => handleViewLoans(minor)}
                  >
                    View Borrowing History
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedMinor && (
        <Card className="bg-surface border-border">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Borrowing History — {selectedMinor.fullName}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedMinor.consentScope !== "BORROWING_AND_HISTORY" ? (
              <p className="text-xs text-muted-foreground">
                Active consent is restricted to membership verification only.
              </p>
            ) : loansLoading ? (
              <p className="text-xs text-muted-foreground">
                Loading borrowing records...
              </p>
            ) : loans.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No borrowing records found.
              </p>
            ) : (
              <div className="overflow-x-auto border border-border rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                    <tr>
                      <th className="p-2.5 font-medium">Title</th>
                      <th className="p-2.5 font-medium">Barcode</th>
                      <th className="p-2.5 font-medium">Status</th>
                      <th className="p-2.5 font-medium">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {loans.map((loan) => (
                      <tr key={loan.loanId}>
                        <td className="p-2.5 font-medium text-foreground">
                          {loan.title}
                        </td>
                        <td className="p-2.5 font-mono">{loan.barcode}</td>
                        <td className="p-2.5">
                          <Badge variant="muted">{loan.status}</Badge>
                        </td>
                        <td className="p-2.5 text-muted-foreground">
                          {new Date(loan.dueAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
