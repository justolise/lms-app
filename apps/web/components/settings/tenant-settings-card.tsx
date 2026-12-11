"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/feedback/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

interface TenantSettingsData {
  tenantId: string;
  defaultReplacementAmount: number;
  currency: string;
  allowPerTitleReplacementOverride: boolean;
  teacherMaxLoans: number;
  teacherLoanDays: number;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
}

export function TenantSettingsCard({ isAdmin }: { isAdmin: boolean }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [defaultReplacementAmount, setDefaultReplacementAmount] =
    useState("1500");
  const [currency, setCurrency] = useState("KES");
  const [allowOverride, setAllowOverride] = useState(true);
  const [teacherMaxLoans, setTeacherMaxLoans] = useState("10");
  const [teacherLoanDays, setTeacherLoanDays] = useState("30");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiClient.get<TenantSettingsData>(
          ENDPOINTS.admin.settings,
        );
        if (!active) return;
        setDefaultReplacementAmount(String(data.defaultReplacementAmount));
        setCurrency(data.currency);
        setAllowOverride(data.allowPerTitleReplacementOverride);
        setTeacherMaxLoans(String(data.teacherMaxLoans));
        setTeacherLoanDays(String(data.teacherLoanDays));
        setEmailEnabled(data.emailNotificationsEnabled);
        setSmsEnabled(data.smsNotificationsEnabled);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load library policies.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await apiClient.patch(ENDPOINTS.admin.settings, {
        defaultReplacementAmount: Number(defaultReplacementAmount),
        currency: currency.trim().toUpperCase(),
        allowPerTitleReplacementOverride: allowOverride,
        teacherMaxLoans: Number(teacherMaxLoans),
        teacherLoanDays: Number(teacherLoanDays),
        emailNotificationsEnabled: emailEnabled,
        smsNotificationsEnabled: smsEnabled,
      });
      setSuccess("Library policies and notification preferences saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save library policies.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="bg-surface border-border">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Library Policies &amp; Notification Preferences
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-xs text-muted-foreground">Loading policies...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            {success && <Alert variant="success">{success}</Alert>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Default Lost-Book Replacement Amount"
                type="number"
                min={0}
                disabled={!isAdmin}
                value={defaultReplacementAmount}
                onChange={(e) => setDefaultReplacementAmount(e.target.value)}
              />
              <Input
                label="Currency (3-letter code)"
                maxLength={3}
                disabled={!isAdmin}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
              <Input
                label="Teacher Max Active Loans"
                type="number"
                min={1}
                max={100}
                disabled={!isAdmin}
                value={teacherMaxLoans}
                onChange={(e) => setTeacherMaxLoans(e.target.value)}
              />
              <Input
                label="Teacher Loan Duration (Days)"
                type="number"
                min={1}
                max={365}
                disabled={!isAdmin}
                value={teacherLoanDays}
                onChange={(e) => setTeacherLoanDays(e.target.value)}
              />
            </div>

            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={allowOverride}
                  onChange={(e) => setAllowOverride(e.target.checked)}
                />
                <span>
                  Allow per-title / per-copy replacement amount overrides
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={emailEnabled}
                  onChange={(e) => setEmailEnabled(e.target.checked)}
                />
                <span>Prioritize Email notifications (Resend)</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={smsEnabled}
                  onChange={(e) => setSmsEnabled(e.target.checked)}
                />
                <span>Enable SMS fallback (Africa&apos;s Talking)</span>
              </label>
            </div>

            {isAdmin && (
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Library Policies"}
              </Button>
            )}
          </form>
        )}
      </CardContent>
    </Card>
  );
}
