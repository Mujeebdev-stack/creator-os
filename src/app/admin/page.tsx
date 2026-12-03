"use client";

import React, { useEffect, useState } from "react";
import { Shield, AlertTriangle, Flag, Users, Sliders } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Tabs
} from "@/components/ui/primitives";
import type {
  AIUsageLogRecord,
  AuditLogRecord,
  FeatureFlagRecord,
  SubscriptionPlanRecord,
  UsageCreditsRecord,
  WorkflowRunRecord,
  WorkspaceRecord
} from "@/lib/types";

export default function AdminPage() {
  const { user, setProjectContextHint, notify } = useApp();
  const [tab, setTab] = useState("plans");
  const [data, setData] = useState<{
    users: Array<{ id: string; email: string; full_name: string; is_super_admin: boolean }>;
    workspaces: WorkspaceRecord[];
    plans: SubscriptionPlanRecord[];
    credits: UsageCreditsRecord[];
    featureFlags: FeatureFlagRecord[];
    apiErrors: AIUsageLogRecord[];
    auditLogs: AuditLogRecord[];
    workflowRuns: WorkflowRunRecord[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAdmin = async () => {
    const res = await fetch("/api/admin", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Forbidden");
      return;
    }
    setData(json);
  };

  useEffect(() => {
    setProjectContextHint("Super Admin Panel");
    loadAdmin();
  }, [setProjectContextHint]);

  const postAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      notify("Admin update saved", "success");
      loadAdmin();
    } else {
      const err = await res.json();
      notify(err.error || "Admin action failed", "error");
    }
  };

  if (error || !user?.is_super_admin) {
    return (
      <AppShell title="Admin Panel" description="Protected system administration.">
        <AlertBanner
          tone="error"
          title="Super Admin Access Required"
          message={error || "Only super administrators can access system-wide controls."}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Super Admin Panel"
      description="Server-protected administration for plans, workspace credits, feature flags, API error monitoring, and audit logs."
    >
      {data && (
        <div className="space-y-5">
          <Tabs
            active={tab}
            onChange={setTab}
            items={[
              { id: "plans", label: "Plan Configuration", count: data.plans.length },
              { id: "workspaces", label: "Workspaces & Credits", count: data.workspaces.length },
              { id: "users", label: "Users", count: data.users.length },
              { id: "flags", label: "Feature Flags", count: data.featureFlags.length },
              { id: "logs", label: "Errors, Jobs & Audit", count: data.apiErrors.length }
            ]}
          />

          {tab === "plans" && (
            <div className="grid gap-4 md:grid-cols-2">
              {data.plans.map((p) => (
                <Card key={p.plan_code} className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{p.display_name} ({p.plan_code})</h3>
                    <Badge variant={p.is_active ? "mint" : "neutral"}>
                      {p.is_active ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      postAction({
                        action: "update_plan",
                        plan_code: p.plan_code,
                        monthly_price_usd: Number(fd.get("usd")),
                        monthly_price_pkr: Number(fd.get("pkr")),
                        max_channels: Number(fd.get("channels")),
                        monthly_ai_credits: Number(fd.get("credits")),
                        is_active: p.is_active
                      });
                    }}
                    className="grid grid-cols-2 gap-2"
                  >
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">USD / mo</span>
                      <Input name="usd" type="number" step="0.01" defaultValue={p.monthly_price_usd} />
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">PKR / mo</span>
                      <Input name="pkr" type="number" step="1" defaultValue={p.monthly_price_pkr} />
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">Max Channels</span>
                      <Input name="channels" type="number" defaultValue={p.max_channels} />
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-secondary)]">Monthly AI Credits</span>
                      <Input name="credits" type="number" defaultValue={p.monthly_ai_credits} />
                    </div>
                    <Button type="submit" size="sm" className="col-span-2">
                      <Sliders className="h-3.5 w-3.5" /> Save Plan Limits
                    </Button>
                  </form>
                </Card>
              ))}
            </div>
          )}

          {tab === "workspaces" && (
            <div className="space-y-3">
              {data.workspaces.map((ws) => {
                const cred = data.credits.find((c) => c.workspace_id === ws.id);
                return (
                  <Card key={ws.id} className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="text-sm font-semibold">{ws.name}</p>
                      <p className="text-[var(--text-secondary)]">
                        Type: {ws.workspace_type} • Credits: {cred?.used_credits ?? 0} / {cred?.total_credits ?? 0}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          postAction({
                            action: "adjust_credits",
                            workspace_id: ws.id,
                            total_credits: (cred?.total_credits ?? 100) + 500
                          })
                        }
                      >
                        +500 Credits
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {tab === "users" && (
            <Card className="space-y-2 text-xs">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-[#B8A0FF]" /> Registered Users
              </h2>
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5"
                >
                  <div>
                    <p className="font-semibold">{u.full_name}</p>
                    <p className="text-[var(--text-secondary)]">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.is_super_admin && <Badge variant="mint">Super Admin</Badge>}
                    {u.id !== user.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          postAction({
                            action: "toggle_admin",
                            user_id: u.id,
                            is_super_admin: !u.is_super_admin
                          })
                        }
                      >
                        {u.is_super_admin ? "Revoke Admin" : "Grant Admin"}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}

          {tab === "flags" && (
            <div className="grid gap-3 md:grid-cols-2">
              {data.featureFlags.map((flag) => (
                <Card key={flag.key} className="flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-mono font-semibold text-[#B8A0FF]">
                      <Flag className="h-3.5 w-3.5" /> {flag.key}
                    </p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{flag.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={flag.enabled ? "secondary" : "outline"}
                    onClick={() =>
                      postAction({ action: "toggle_flag", key: flag.key, enabled: !flag.enabled })
                    }
                  >
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </Button>
                </Card>
              ))}
            </div>
          )}

          {tab === "logs" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="space-y-2 text-xs">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4 text-rose-400" /> Recent AI API Errors
                </h3>
                {data.apiErrors.length === 0 ? (
                  <p className="text-[var(--text-secondary)]">Zero AI provider errors logged.</p>
                ) : (
                  data.apiErrors.map((err) => (
                    <div key={err.id} className="rounded bg-[var(--bg-secondary)] p-2">
                      <p className="font-mono text-rose-300">
                        {err.provider_slug} ({err.model_id})
                      </p>
                      <p className="text-[var(--text-secondary)]">{err.error_message}</p>
                    </div>
                  ))
                )}
              </Card>

              <Card className="space-y-2 text-xs">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Shield className="h-4 w-4 text-[#73D7C1]" /> Security & System Audit Logs
                </h3>
                {data.auditLogs.slice(0, 15).map((al) => (
                  <div key={al.id} className="flex justify-between rounded bg-[var(--bg-secondary)] p-2">
                    <span className="font-mono">{al.action}</span>
                    <span className="text-[var(--text-secondary)]">{al.resource_type}</span>
                  </div>
                ))}
              </Card>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
