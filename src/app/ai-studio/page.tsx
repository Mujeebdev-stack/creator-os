"use client";

import React, { useEffect, useState } from "react";
import { Cpu, CheckCircle2, XCircle, KeyRound, RefreshCw, Shield, Trash2 } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { TASK_ROUTING_DEFAULTS } from "@/lib/ai/catalog";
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
import type { AIProviderCategory, AIUsageLogRecord } from "@/lib/types";

interface ProviderRow {
  slug: string;
  name: string;
  category: AIProviderCategory;
  description: string;
  docsUrl: string;
  envVarName: string;
  models: Array<{ id: string; label: string; tier: string }>;
  enabled: boolean;
  default_model: string;
  priority_order: number;
  has_workspace_key: boolean;
  has_env_key: boolean;
  key_hint: string;
  last_test_status: "untested" | "ok" | "error";
  last_error: string | null;
  request_count: number;
  error_count: number;
  total_spend_usd: number;
}

export default function AIStudioPage() {
  const { activeWorkspace, setProjectContextHint, notify, refreshSession } = useApp();
  const [tab, setTab] = useState("providers");
  const [catFilter, setCatFilter] = useState<"all" | AIProviderCategory>("all");
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [customModelDrafts, setCustomModelDrafts] = useState<Record<string, string>>({});
  const [liveModelsBySlug, setLiveModelsBySlug] = useState<
    Record<string, Array<{ id: string; label: string }>>
  >({});
  const [syncingModelsSlug, setSyncingModelsSlug] = useState<string | null>(null);
  const [testingSlug, setTestingSlug] = useState<string | null>(null);
  const [usage, setUsage] = useState<{
    dailySpendUsd: number;
    monthlySpendUsd: number;
    monthlyLimitUsd: number;
    spendingProtectionEnabled: boolean;
    byProvider: Array<{ provider: string; requests: number; errors: number; tokens: number; costUsd: number }>;
    recentLogs: AIUsageLogRecord[];
  } | null>(null);
  const [spendLimit, setSpendLimit] = useState(25);
  const [spendProtection, setSpendProtection] = useState(true);

  const loadData = async () => {
    const [pRes, uRes] = await Promise.all([
      fetch("/api/ai/providers", { cache: "no-store" }),
      fetch("/api/ai/usage", { cache: "no-store" })
    ]);
    if (pRes.ok) {
      const pJson = await pRes.json();
      setProviders(pJson.providers || []);
    }
    if (uRes.ok) {
      const uJson = await uRes.json();
      setUsage(uJson);
      setSpendLimit(uJson.monthlyLimitUsd ?? 25);
      setSpendProtection(Boolean(uJson.spendingProtectionEnabled));
    }
  };

  useEffect(() => {
    setProjectContextHint("AI Studio & Multi-Model Gateway");
    if (activeWorkspace) loadData();
  }, [activeWorkspace, setProjectContextHint]);

  const saveProvider = async (
    slug: string,
    patch: { enabled?: boolean; default_model?: string; priority_order?: number; api_key?: string }
  ) => {
    const res = await fetch("/api/ai/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider_slug: slug, ...patch })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to save provider", "error");
      return;
    }
    if (patch.api_key) {
      setKeyDrafts((prev) => ({ ...prev, [slug]: "" }));
    }
    notify(`Updated ${slug}`, "success");
    await loadData();
  };

  const testProvider = async (slug: string) => {
    setTestingSlug(slug);
    try {
      const res = await fetch("/api/ai/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", provider_slug: slug })
      });
      const data = await res.json();
      notify(`${slug}: ${data.message} (${data.latencyMs}ms)`, data.ok ? "success" : "error");
      await loadData();
    } finally {
      setTestingSlug(null);
    }
  };

  const syncLiveModels = async (slug: string) => {
    setSyncingModelsSlug(slug);
    try {
      const res = await fetch("/api/ai/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "fetch_models", provider_slug: slug })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.errorMessage || "Unable to fetch live models", "error");
        return;
      }
      setLiveModelsBySlug((prev) => ({ ...prev, [slug]: data.models || [] }));
      notify(`Synced ${data.models?.length || 0} live models from ${slug}`, "success");
    } finally {
      setSyncingModelsSlug(null);
    }
  };

  const removeSecret = async (slug: string) => {
    await fetch(`/api/ai/providers?provider_slug=${encodeURIComponent(slug)}`, {
      method: "DELETE"
    });
    notify(`Removed workspace key for ${slug}`, "info");
    await loadData();
  };

  const saveSpendSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/workspaces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_settings",
        workspaceId: activeWorkspace?.id,
        monthly_spend_limit_usd: Number(spendLimit),
        spending_protection_enabled: spendProtection
      })
    });
    if (res.ok) {
      notify("Spending protection updated", "success");
      await refreshSession();
      await loadData();
    }
  };

  const filtered = providers.filter((p) => catFilter === "all" || p.category === catFilter);

  return (
    <AppShell
      title="AI Studio — Multi-Model Gateway"
      description="Configure independent Text, Image, Voice, and Research API providers with encrypted server-side key storage, fallback ordering, and cost controls."
    >
      <div className="space-y-5">
        <AlertBanner
          tone="info"
          title="Zero Client-Side Secret Exposure"
          message="All API keys are encrypted with AES-256-GCM on the server and never returned to browser JavaScript or stored in localStorage."
        />

        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "providers", label: "Providers & Keys", count: providers.length },
            { id: "routing", label: "Task-Based Routing" },
            { id: "usage", label: "Usage, Spend & Error Logs" }
          ]}
        />

        {tab === "providers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(["all", "text", "image", "voice", "research"] as const).map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={catFilter === cat ? "primary" : "outline"}
                  onClick={() => setCatFilter(cat)}
                  className="capitalize"
                >
                  {cat === "all" ? "All Providers" : cat}
                </Button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((p) => (
                <Card key={p.slug} className="space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{p.name}</h3>
                        <Badge variant="accent">{p.category}</Badge>
                        {p.last_test_status === "ok" && (
                          <Badge variant="mint">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </Badge>
                        )}
                        {p.last_test_status === "error" && (
                          <Badge variant="danger">
                            <XCircle className="h-3 w-3" /> Error
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[var(--text-secondary)]">{p.description}</p>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px]">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={(e) => saveProvider(p.slug, { enabled: e.target.checked })}
                      />
                      Enabled
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <Label className="flex items-center justify-between">
                        <span>
                          Default Model ({(liveModelsBySlug[p.slug]?.length || p.models.length)} available)
                        </span>
                        <button
                          type="button"
                          onClick={() => syncLiveModels(p.slug)}
                          disabled={syncingModelsSlug === p.slug}
                          className="text-[10px] text-[#B8A0FF] hover:underline disabled:opacity-50"
                        >
                          {syncingModelsSlug === p.slug ? "Syncing..." : "Sync Live Models"}
                        </button>
                      </Label>
                      {(() => {
                        const liveList = liveModelsBySlug[p.slug] || [];
                        const merged = [
                          ...p.models.map((m) => ({ id: m.id, label: m.label })),
                          ...liveList.filter((lm) => !p.models.some((bm) => bm.id === lm.id))
                        ];
                        const isKnown = merged.some((m) => m.id === p.default_model);
                        return (
                          <Select
                            value={isKnown ? p.default_model : "__custom__"}
                            onChange={(e) => {
                              if (e.target.value !== "__custom__") {
                                saveProvider(p.slug, { default_model: e.target.value });
                              }
                            }}
                            className="h-8 text-xs"
                          >
                            {merged.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                            {!isKnown && (
                              <option value="__custom__">Custom: {p.default_model}</option>
                            )}
                          </Select>
                        );
                      })()}
                    </div>
                    <div>
                      <Label>Fallback Priority</Label>
                      <Input
                        type="number"
                        min={1}
                        max={999}
                        defaultValue={p.priority_order}
                        onBlur={(e) =>
                          saveProvider(p.slug, { priority_order: Number(e.target.value) || 100 })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <Input
                      value={customModelDrafts[p.slug] ?? ""}
                      onChange={(e) =>
                        setCustomModelDrafts({ ...customModelDrafts, [p.slug]: e.target.value })
                      }
                      placeholder={`Or enter custom model ID (active: ${p.default_model})`}
                      className="h-7 text-[11px]"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!customModelDrafts[p.slug]?.trim()}
                      onClick={() => {
                        const modelId = customModelDrafts[p.slug]?.trim();
                        if (!modelId) return;
                        saveProvider(p.slug, { default_model: modelId });
                        setCustomModelDrafts((prev) => ({ ...prev, [p.slug]: "" }));
                      }}
                      className="h-7 text-[11px]"
                    >
                      Set Model
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1">
                        <KeyRound className="h-3 w-3" /> API Key ({p.envVarName})
                      </span>
                      {p.key_hint && (
                        <span className="font-mono text-[10px] text-[#73D7C1]">{p.key_hint}</span>
                      )}
                    </Label>
                    <div className="flex gap-1.5">
                      <Input
                        type="password"
                        value={keyDrafts[p.slug] || ""}
                        onChange={(e) => setKeyDrafts({ ...keyDrafts, [p.slug]: e.target.value })}
                        placeholder={p.has_workspace_key ? "Enter new key to rotate..." : "Paste API key..."}
                        className="h-8 text-xs"
                      />
                      <Button
                        size="sm"
                        onClick={() =>
                          saveProvider(p.slug, { api_key: keyDrafts[p.slug] || "", enabled: true })
                        }
                        disabled={!keyDrafts[p.slug]?.trim()}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={testingSlug === p.slug}
                        onClick={() => testProvider(p.slug)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Test
                      </Button>
                      {p.has_workspace_key && (
                        <Button size="sm" variant="ghost" onClick={() => removeSecret(p.slug)}>
                          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      )}
                    </div>
                    {p.last_error && (
                      <p className="text-[11px] text-rose-300">Last error: {p.last_error}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-2 text-[11px] text-[var(--text-secondary)]">
                    <span>
                      Requests: {p.request_count} • Errors: {p.error_count}
                    </span>
                    <span className="font-mono">Est. Spend: ${p.total_spend_usd.toFixed(4)}</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "routing" && (
          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Cpu className="h-4 w-4 text-[#B8A0FF]" /> Automatic Task Routing Matrix
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              When the top bar is set to <strong>Auto Route</strong>, CREATOR OS chooses the appropriate model tier per task and automatically falls back by priority order if a provider errors.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                    <th className="py-2 pr-4">Task</th>
                    <th className="py-2 pr-4">Preferred Tier</th>
                    <th className="py-2">Routing Rationale</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(TASK_ROUTING_DEFAULTS).map(([k, info]) => (
                    <tr key={k} className="border-b border-[var(--border-color)]/60">
                      <td className="py-2 pr-4 font-medium">{info.label}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={info.preferredTier === "flagship" ? "accent" : "mint"}>
                          {info.preferredTier}
                        </Badge>
                      </td>
                      <td className="py-2 text-[var(--text-secondary)]">{info.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === "usage" && usage && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <p className="text-xs text-[var(--text-secondary)]">Daily Estimated Spend</p>
                <p className="mt-1 text-xl font-semibold">${usage.dailySpendUsd.toFixed(4)}</p>
              </Card>
              <Card>
                <p className="text-xs text-[var(--text-secondary)]">Monthly Estimated Spend</p>
                <p className="mt-1 text-xl font-semibold text-[#73D7C1]">
                  ${usage.monthlySpendUsd.toFixed(4)} / ${usage.monthlyLimitUsd.toFixed(2)}
                </p>
              </Card>
              <Card>
                <form onSubmit={saveSpendSettings} className="space-y-2 text-xs">
                  <Label className="flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-[#B8A0FF]" /> Monthly Spend Limit (USD)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={0}
                      step="1"
                      value={spendLimit}
                      onChange={(e) => setSpendLimit(Number(e.target.value))}
                      className="h-8"
                    />
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={spendProtection}
                      onChange={(e) => setSpendProtection(e.target.checked)}
                    />
                    Confirm before costly operations (&gt;$0.05)
                  </label>
                </form>
              </Card>
            </div>

            <Card>
              <h3 className="mb-3 text-sm font-semibold">Recent AI Gateway Logs</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)]">
                      <th className="py-2 pr-3">Task</th>
                      <th className="py-2 pr-3">Provider / Model</th>
                      <th className="py-2 pr-3">Tokens</th>
                      <th className="py-2 pr-3">Est. Cost</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.recentLogs.map((log) => (
                      <tr key={log.id} className="border-b border-[var(--border-color)]/60">
                        <td className="py-2 pr-3">{log.task_type}</td>
                        <td className="py-2 pr-3 font-mono text-[11px]">
                          {log.provider_slug} / {log.model_id}
                          {log.fallback_used && <Badge variant="warn" className="ml-1">fallback</Badge>}
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          {log.input_tokens + log.output_tokens}
                        </td>
                        <td className="py-2 pr-3 font-mono">${log.estimated_cost_usd.toFixed(5)}</td>
                        <td className="py-2">
                          <Badge variant={log.status === "success" ? "mint" : "danger"}>
                            {log.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
