"use client";

import React, { useEffect, useState } from "react";
import { User, Users, CreditCard, Server, Trash2, UserPlus, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { formatCurrency } from "@/lib/utils";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Tabs
} from "@/components/ui/primitives";
import type { SubscriptionPlanRecord, SubscriptionRecord, WorkspaceRole } from "@/lib/types";

export default function SettingsPage() {
  const { user, activeWorkspace, setProjectContextHint, refreshSession, notify, setTheme } = useApp();
  const [tab, setTab] = useState("profile");

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    timezone: user?.timezone || "UTC",
    preferred_theme: user?.preferred_theme || "dark"
  });

  const [members, setMembers] = useState<
    Array<{ id: string; email: string; full_name: string; role: WorkspaceRole }>
  >([]);
  const [invitations, setInvitations] = useState<Array<{ id: string; email: string; role: string }>>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "manager" | "editor" | "viewer">("editor");

  const [billing, setBilling] = useState<{
    plans: SubscriptionPlanRecord[];
    subscription: SubscriptionRecord | null;
    gateways: { stripeConfigured: boolean; pakistanBillingEnabled: boolean };
  }>({ plans: [], subscription: null, gateways: { stripeConfigured: false, pakistanBillingEnabled: true } });

  const [health, setHealth] = useState<{
    storageMode: string;
    supabaseConfigured: boolean;
    youtubeOAuthConfigured: boolean;
    stripeConfigured: boolean;
  } | null>(null);

  const loadSettingsData = async () => {
    const [mRes, bRes, hRes] = await Promise.all([
      fetch("/api/workspaces/members", { cache: "no-store" }),
      fetch("/api/billing", { cache: "no-store" }),
      fetch("/api/health", { cache: "no-store" })
    ]);
    if (mRes.ok) {
      const m = await mRes.json();
      setMembers(m.members || []);
      setInvitations(m.invitations || []);
    }
    if (bRes.ok) setBilling(await bRes.json());
    if (hRes.ok) setHealth(await hRes.json());
  };

  useEffect(() => {
    setProjectContextHint("Workspace Settings & Billing");
    if (user) {
      setProfileForm({
        full_name: user.full_name,
        timezone: user.timezone,
        preferred_theme: user.preferred_theme
      });
    }
    if (activeWorkspace) loadSettingsData();
  }, [user, activeWorkspace, setProjectContextHint]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileForm)
    });
    if (res.ok) {
      setTheme(profileForm.preferred_theme);
      await refreshSession();
      notify("Profile saved", "success");
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/workspaces/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Invite failed", "error");
      return;
    }
    setInviteEmail("");
    notify("Team member invited", "success");
    loadSettingsData();
  };

  const handleSelectPlan = async (
    planCode: string,
    provider: "none" | "stripe" | "manual_pk"
  ) => {
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan_code: planCode, billing_provider: provider })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Billing update failed", "error");
      return;
    }
    notify(`Workspace plan updated to ${planCode.toUpperCase()}`, "success");
    await refreshSession();
    await loadSettingsData();
  };

  return (
    <AppShell
      title="Settings, Team & Billing"
      description="Manage user profile, role-based workspace invitations, configurable subscription plans, and environment integrations."
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "profile", label: "Profile" },
            { id: "team", label: "Team & Permissions", count: members.length },
            { id: "billing", label: "Subscriptions & Billing" },
            { id: "integrations", label: "System & Integrations" }
          ]}
        />

        {tab === "profile" && (
          <Card className="max-w-xl">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <User className="h-4 w-4 text-[#B8A0FF]" /> Account Profile
            </h2>
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <Label>Email</Label>
                <Input disabled value={user?.email || ""} />
              </div>
              <div>
                <Label>Full Name</Label>
                <Input
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Timezone</Label>
                  <Input
                    value={profileForm.timezone}
                    onChange={(e) => setProfileForm({ ...profileForm, timezone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Preferred Theme</Label>
                  <Select
                    value={profileForm.preferred_theme}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        preferred_theme: e.target.value as "dark" | "light"
                      })
                    }
                  >
                    <option value="dark">Dark (Default)</option>
                    <option value="light">Light</option>
                  </Select>
                </div>
              </div>
              <Button type="submit">Save Profile</Button>
            </form>
          </Card>
        )}

        {tab === "team" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <UserPlus className="h-4 w-4 text-[#73D7C1]" /> Invite Team Member
              </h2>
              <form onSubmit={handleInvite} className="space-y-3 text-xs">
                <div>
                  <Label>Member Email</Label>
                  <Input
                    required
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="editor@agency.com"
                  />
                </div>
                <div>
                  <Label>Workspace Role</Label>
                  <Select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "admin" | "manager" | "editor" | "viewer")
                    }
                  >
                    <option value="admin">Admin (manage workspace & BYOK keys)</option>
                    <option value="manager">Manager (manage clients, tasks & approvals)</option>
                    <option value="editor">Editor (create & edit content)</option>
                    <option value="viewer">Viewer (read-only access)</option>
                  </Select>
                </div>
                <Button type="submit" className="w-full">
                  Send Invitation
                </Button>
              </form>
            </Card>

            <Card className="space-y-3 lg:col-span-8">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-[#B8A0FF]" /> Workspace Members
              </h2>
              <div className="space-y-2">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{m.full_name}</p>
                      <p className="text-[var(--text-secondary)]">{m.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.role === "owner" ? (
                        <Badge variant="accent">owner</Badge>
                      ) : (
                        <>
                          <Select
                            value={m.role}
                            onChange={async (e) => {
                              await fetch("/api/workspaces/members", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ memberId: m.id, role: e.target.value })
                              });
                              loadSettingsData();
                            }}
                            className="h-7 w-28 text-[11px]"
                          >
                            <option value="admin">admin</option>
                            <option value="manager">manager</option>
                            <option value="editor">editor</option>
                            <option value="viewer">viewer</option>
                          </Select>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/workspaces/members?memberId=${m.id}`, { method: "DELETE" });
                              loadSettingsData();
                            }}
                            className="text-[var(--text-secondary)] hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {invitations.length > 0 && (
                  <div className="pt-2">
                    <p className="mb-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                      Pending Invitations
                    </p>
                    {invitations.map((inv) => (
                      <div key={inv.id} className="flex justify-between text-xs text-[var(--text-secondary)]">
                        <span>
                          {inv.email} ({inv.role})
                        </span>
                        <Badge variant="warn">Pending</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {tab === "billing" && (
          <div className="space-y-4">
            <AlertBanner
              tone="info"
              title="Dynamic Plan Pricing & Multi-Gateway Ready"
              message="Plan prices and limits are configured in the Admin Panel. Supports Stripe (when configured) and Pakistan-friendly payment adapters (PayFast / JazzCash / Manual Invoice)."
            />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {billing.plans.map((plan) => {
                const isCurrent = billing.subscription?.plan_code === plan.plan_code;
                return (
                  <Card key={plan.plan_code} className="flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">{plan.display_name}</h3>
                        {isCurrent && <Badge variant="mint">Current</Badge>}
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{formatCurrency(plan.monthly_price_usd)}/mo</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {formatCurrency(plan.monthly_price_pkr, "PKR")}/mo
                        </p>
                      </div>
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                        {plan.features.map((f, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#73D7C1]" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <Button
                        size="sm"
                        variant={isCurrent ? "outline" : "primary"}
                        disabled={isCurrent}
                        onClick={() => handleSelectPlan(plan.plan_code, "none")}
                        className="w-full"
                      >
                        <CreditCard className="h-3.5 w-3.5" />{" "}
                        {isCurrent ? "Active Plan" : "Activate Plan"}
                      </Button>
                      {billing.gateways.pakistanBillingEnabled && plan.monthly_price_usd > 0 && !isCurrent && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSelectPlan(plan.plan_code, "manual_pk")}
                          className="w-full text-[11px]"
                        >
                          Request PK Bank / PayFast Invoice
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {tab === "integrations" && health && (
          <Card className="space-y-3 text-xs">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Server className="h-4 w-4 text-[#73D7C1]" /> Backend & Integration Status
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <p className="font-semibold">Database Persistence Mode</p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  {health.supabaseConfigured
                    ? "Supabase Cloud PostgreSQL + RLS Active"
                    : "Local Persistent DB (.data/creator-os-db.json) — Set NEXT_PUBLIC_SUPABASE_URL, ANON_KEY & SERVICE_ROLE_KEY for Supabase Cloud."}
                </p>
              </div>
              <div className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <p className="font-semibold">YouTube OAuth 2.0</p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  {health.youtubeOAuthConfigured
                    ? "Configured (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET present)"
                    : "Not configured — Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local."}
                </p>
              </div>
              <div className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <p className="font-semibold">Stripe Billing</p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  {health.stripeConfigured
                    ? "Configured"
                    : "Optional — Set STRIPE_SECRET_KEY & STRIPE_WEBHOOK_SECRET when ready for live card checkouts."}
                </p>
              </div>
              <div className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <p className="font-semibold">BYOK AI Gateway</p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  Configure provider keys &amp; models in <a href="/ai-studio" className="text-[#B8A0FF] underline">AI Studio</a>.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
