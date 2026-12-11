"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/feedback/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/auth-context";

interface InvitationRow {
  id: string;
  email: string;
  fullName: string;
  role: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export function InvitationsPanel() {
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";
  const allowedRoles = isAdmin
    ? (["LIBRARIAN", "TEACHER", "MEMBER", "PARENT"] as const)
    : (["MEMBER", "PARENT"] as const);

  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteRole, setInviteRole] = useState<string>(allowedRoles[0]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadInvitations = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await apiClient.get<InvitationRow[]>(
        ENDPOINTS.invitations.list,
      );
      setInvitations(rows || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load invitations.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  async function handleSendInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSending(true);
    try {
      const res = await apiClient.post<{
        email: string;
        role: string;
        emailSent: boolean;
      }>(ENDPOINTS.invitations.create, {
        email: email.trim(),
        fullName: fullName.trim(),
        role: inviteRole,
      });
      setEmail("");
      setFullName("");
      setSuccess(
        res.emailSent
          ? `Invitation link emailed to ${res.email} (${res.role}).`
          : `Invitation created for ${res.email}, but email delivery failed.`,
      );
      await loadInvitations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send invitation.",
      );
    } finally {
      setSending(false);
    }
  }

  async function handleRevoke(id: string) {
    setError(null);
    try {
      await apiClient.delete(ENDPOINTS.invitations.revoke(id));
      setSuccess("Invitation revoked.");
      await loadInvitations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to revoke invitation.",
      );
    }
  }

  function getStatus(inv: InvitationRow) {
    if (inv.acceptedAt)
      return { label: "Accepted", variant: "success" as const };
    if (inv.revokedAt) return { label: "Revoked", variant: "muted" as const };
    if (new Date(inv.expiresAt).getTime() <= Date.now()) {
      return { label: "Expired", variant: "warning" as const };
    }
    return { label: "Pending", variant: "primary" as const };
  }

  return (
    <Card className="bg-surface border-border">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Email Invitations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <form
          onSubmit={handleSendInvite}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <Input
            label="Full Name"
            required
            placeholder="e.g. Grace Wanjiku"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="grace@school.ke"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="space-y-1">
            <label
              htmlFor="invite-role-select"
              className="block text-xs font-medium text-foreground"
            >
              Role
            </label>
            <select
              id="invite-role-select"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
            >
              {allowedRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={sending} className="h-10">
            {sending ? "Sending..." : "Send Invite Link"}
          </Button>
        </form>

        {loading ? (
          <p className="text-xs text-muted-foreground">
            Loading invitations...
          </p>
        ) : invitations.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No invitations sent yet.
          </p>
        ) : (
          <div className="overflow-x-auto border border-border rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                <tr>
                  <th className="p-2.5 font-medium">Name</th>
                  <th className="p-2.5 font-medium">Email</th>
                  <th className="p-2.5 font-medium">Role</th>
                  <th className="p-2.5 font-medium">Status</th>
                  <th className="p-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invitations.map((inv) => {
                  const status = getStatus(inv);
                  return (
                    <tr key={inv.id}>
                      <td className="p-2.5 font-medium text-foreground">
                        {inv.fullName}
                      </td>
                      <td className="p-2.5 text-muted-foreground">
                        {inv.email}
                      </td>
                      <td className="p-2.5">{inv.role}</td>
                      <td className="p-2.5">
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </td>
                      <td className="p-2.5 text-right">
                        {status.label === "Pending" && (
                          <Button
                            type="button"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() => handleRevoke(inv.id)}
                          >
                            Revoke
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
