"use client";

import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  Sparkles,
  Calendar,
  RefreshCw,
  Download,
  Trash2,
  Link2,
  CheckSquare
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import { downloadBlobFile } from "@/lib/utils";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Select,
  Tabs,
  Textarea
} from "@/components/ui/primitives";
import type {
  AnalyticsSnapshotRecord,
  ChannelRecord,
  ContentCalendarRecord,
  PipelineStage,
  ScriptRecord,
  SeoMetadataRecord
} from "@/lib/types";

export default function GrowthPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();

  const seoList = useWorkspaceCollection<SeoMetadataRecord>("seo_metadata");
  const calendar = useWorkspaceCollection<ContentCalendarRecord>("content_calendar");
  const channels = useWorkspaceCollection<ChannelRecord>("channels");
  const scripts = useWorkspaceCollection<ScriptRecord>("scripts");

  const [tab, setTab] = useState("seo");

  // SEO Generator state
  const [seoInput, setSeoInput] = useState({
    topic: "",
    primary_keyword: "",
    script_id: "",
    include_affiliate_disclosure: false
  });

  // Calendar form
  const [calForm, setCalForm] = useState({
    title: "",
    channel_id: "",
    scheduled_date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    scheduled_time: "15:00",
    production_status: "ideas" as PipelineStage
  });

  // YouTube OAuth & Analytics state
  const [ytStatus, setYtStatus] = useState<{
    configured: boolean;
    authUrl: string | null;
    connections: Array<{ id: string; youtube_channel_id: string; channel_title: string }>;
    snapshots: AnalyticsSnapshotRecord[];
    requiredEnvVars: string[];
  }>({ configured: false, authUrl: null, connections: [], snapshots: [], requiredEnvVars: [] });
  const [syncingYt, setSyncingYt] = useState(false);

  const loadYt = async () => {
    const res = await fetch("/api/youtube/oauth", { cache: "no-store" });
    if (res.ok) {
      setYtStatus(await res.json());
    }
  };

  useEffect(() => {
    setProjectContextHint("Growth, YouTube SEO & Analytics");
    loadYt();
  }, [setProjectContextHint]);

  const handleGenerateSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    const linked = scripts.items.find((s) => s.id === seoInput.script_id);
    const res = await runAI("seo_pack", {
      topic: seoInput.topic || linked?.title,
      primary_keyword: seoInput.primary_keyword,
      include_affiliate_disclosure: seoInput.include_affiliate_disclosure,
      script_excerpt: linked?.content_md.slice(0, 1200) || ""
    });
    if (!res?.structured) return;
    const s = res.structured as Partial<SeoMetadataRecord>;
    await seoList.createItem({
      script_id: seoInput.script_id || null,
      primary_title: s.primary_title || seoInput.topic,
      title_variations: s.title_variations || [],
      description_text: s.description_text || "",
      primary_keywords: s.primary_keywords || [],
      secondary_keywords: s.secondary_keywords || [],
      tags: s.tags || [],
      hashtags: s.hashtags || [],
      chapters: s.chapters || [],
      pinned_comment: s.pinned_comment || "",
      related_suggestions: s.related_suggestions || []
    });
  };

  const handleAddCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calForm.title.trim()) return;
    await calendar.createItem({
      title: calForm.title,
      channel_id: calForm.channel_id || null,
      scheduled_date: calForm.scheduled_date,
      scheduled_time: calForm.scheduled_time,
      production_status: calForm.production_status,
      checklist: [
        { id: "1", label: "Script approved", done: false },
        { id: "2", label: "Thumbnail 1280x720 ready", done: false },
        { id: "3", label: "SEO chapters & disclosures checked", done: false }
      ],
      reminder_enabled: true
    });
    setCalForm((p) => ({ ...p, title: "" }));
  };

  const handleSyncAnalytics = async () => {
    setSyncingYt(true);
    try {
      const res = await fetch("/api/youtube/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_analytics" })
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.errorMessage || "Sync failed", "error");
      } else {
        notify(`Synced ${data.syncedDays} days of authorized YouTube Analytics`, "success");
        await loadYt();
      }
    } finally {
      setSyncingYt(false);
    }
  };

  const exportAnalyticsCsv = () => {
    const header = "date,views,watch_time_hours,subscribers_gained,avg_view_duration_sec\n";
    const rows = ytStatus.snapshots
      .map(
        (s) =>
          `${s.snapshot_date},${s.views},${s.watch_time_hours},${s.subscribers_gained},${s.avg_view_duration_sec}`
      )
      .join("\n");
    downloadBlobFile("youtube-analytics-report.csv", header + rows, "text/csv");
  };

  return (
    <AppShell
      title="Growth & YouTube SEO"
      description="Search-aligned titles, structured descriptions, chapters, publishing calendar, Google OAuth, and real YouTube Analytics."
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "seo", label: "11.1-11.4 YouTube SEO", count: seoList.items.length },
            { id: "calendar", label: "11.5 Publishing Calendar", count: calendar.items.length },
            { id: "analytics", label: "11.6 Connected Analytics & OAuth", count: ytStatus.connections.length }
          ]}
        />

        {tab === "seo" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="space-y-3 lg:col-span-4">
              <h2 className="text-sm font-semibold">Generate Metadata Pack</h2>
              <form onSubmit={handleGenerateSeo} className="space-y-2.5 text-xs">
                <div>
                  <Label>Working Video Topic / Title</Label>
                  <Input
                    required
                    value={seoInput.topic}
                    onChange={(e) => setSeoInput({ ...seoInput, topic: e.target.value })}
                    placeholder="Why the 1858 Transatlantic Cable Failed"
                  />
                </div>
                <div>
                  <Label>Primary Target Keyword</Label>
                  <Input
                    required
                    value={seoInput.primary_keyword}
                    onChange={(e) => setSeoInput({ ...seoInput, primary_keyword: e.target.value })}
                    placeholder="1858 transatlantic telegraph cable"
                  />
                </div>
                <div>
                  <Label>Link Script (Optional)</Label>
                  <Select
                    value={seoInput.script_id}
                    onChange={(e) => setSeoInput({ ...seoInput, script_id: e.target.value })}
                  >
                    <option value="">None</option>
                    {scripts.items.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={seoInput.include_affiliate_disclosure}
                    onChange={(e) =>
                      setSeoInput({ ...seoInput, include_affiliate_disclosure: e.target.checked })
                    }
                  />
                  Include affiliate disclaimer block
                </label>
                <Button type="submit" loading={generating} className="w-full">
                  <Sparkles className="h-3.5 w-3.5" /> Generate SEO Pack
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-8">
              {seoList.items.map((seo) => (
                <Card key={seo.id} className="space-y-3 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-semibold">{seo.primary_title}</h3>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {seo.primary_keywords.map((k) => (
                          <Badge key={k} variant="mint">
                            Primary: {k}
                          </Badge>
                        ))}
                        {seo.secondary_keywords.slice(0, 4).map((k) => (
                          <Badge key={k} variant="neutral">
                            {k}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => seoList.deleteItem(seo.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {seo.title_variations.length > 0 && (
                    <div>
                      <p className="font-semibold text-[#B8A0FF]">Title Variations</p>
                      <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                        {seo.title_variations.map((tv, idx) => (
                          <li key={idx}>
                            • <span className="text-[var(--text-primary)]">{tv.title}</span> ({tv.angle})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <p className="font-semibold">Description & Chapters</p>
                    <Textarea readOnly value={seo.description_text} className="mt-1 min-h-[120px] text-xs" />
                  </div>

                  {seo.pinned_comment && (
                    <div className="rounded bg-[var(--bg-secondary)] p-2">
                      <span className="font-semibold text-[#73D7C1]">Pinned Comment: </span>
                      <span>{seo.pinned_comment}</span>
                    </div>
                  )}
                </Card>
              ))}
              {seoList.items.length === 0 && (
                <EmptyState
                  icon={TrendingUp}
                  title="No SEO Packs Saved"
                  description="Generate titles, clean descriptions, timestamp chapters, and keyword groups without keyword stuffing."
                />
              )}
            </div>
          </div>
        )}

        {tab === "calendar" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 text-sm font-semibold">Schedule Video</h2>
              <form onSubmit={handleAddCalendar} className="space-y-2.5 text-xs">
                <div>
                  <Label>Video Title</Label>
                  <Input
                    required
                    value={calForm.title}
                    onChange={(e) => setCalForm({ ...calForm, title: e.target.value })}
                    placeholder="Episode 14: Deep Sea Submersibles"
                  />
                </div>
                <div>
                  <Label>Channel</Label>
                  <Select
                    value={calForm.channel_id}
                    onChange={(e) => setCalForm({ ...calForm, channel_id: e.target.value })}
                  >
                    <option value="">Workspace default</option>
                    {channels.items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Publish Date</Label>
                    <Input
                      type="date"
                      value={calForm.scheduled_date}
                      onChange={(e) => setCalForm({ ...calForm, scheduled_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Time</Label>
                    <Input
                      type="time"
                      value={calForm.scheduled_time}
                      onChange={(e) => setCalForm({ ...calForm, scheduled_time: e.target.value })}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  <Calendar className="h-3.5 w-3.5" /> Add to Publishing Calendar
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-8">
              {calendar.items.map((item) => (
                <Card key={item.id} className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {item.scheduled_date} at {item.scheduled_time}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">{item.production_status}</Badge>
                      {item.is_demo && <Badge variant="demo">DEMO</Badge>}
                      <button
                        type="button"
                        onClick={() => calendar.deleteItem(item.id)}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.checklist.map((chk) => (
                      <button
                        key={chk.id}
                        type="button"
                        onClick={() => {
                          const updated = item.checklist.map((c) =>
                            c.id === chk.id ? { ...c, done: !c.done } : c
                          );
                          calendar.updateItem(item.id, { checklist: updated });
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                          chk.done
                            ? "border-[#73D7C1]/40 bg-[#73D7C1]/10 text-[#73D7C1]"
                            : "border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <CheckSquare className="h-3 w-3" /> {chk.label}
                      </button>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "analytics" && (
          <div className="space-y-4">
            {!ytStatus.configured ? (
              <Card className="space-y-3">
                <AlertBanner
                  tone="warn"
                  title="YouTube OAuth Integration Setup Required"
                  message="Google OAuth credentials are not configured on this server yet. CREATOR OS never displays fabricated channel analytics."
                />
                <div className="space-y-2 text-xs text-[var(--text-secondary)]">
                  <p className="font-semibold text-[var(--text-primary)]">How to enable live YouTube connections:</p>
                  <ol className="list-decimal pl-5 space-y-1">
                    <li>Create an OAuth 2.0 Client ID in Google Cloud Console and enable YouTube Data API v3 + YouTube Analytics API.</li>
                    <li>Add authorized redirect URI: <code className="text-[#B8A0FF]">/api/youtube/callback</code>.</li>
                    <li>Set <code className="text-[#B8A0FF]">GOOGLE_CLIENT_ID</code> and <code className="text-[#B8A0FF]">GOOGLE_CLIENT_SECRET</code> in <code className="text-[#B8A0FF]">.env.local</code> (or Vercel/Netlify env vars).</li>
                  </ol>
                </div>
              </Card>
            ) : (
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-semibold">
                    {ytStatus.connections.length > 0
                      ? `Connected: ${ytStatus.connections.map((c) => c.channel_title).join(", ")}`
                      : "Google OAuth Ready — Connect Your YouTube Channel"}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    Requests minimal read-only + analytics scopes; upload scope optional.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ytStatus.authUrl && (
                    <a href={ytStatus.authUrl}>
                      <Button size="sm">
                        <Link2 className="h-3.5 w-3.5" /> Connect YouTube OAuth
                      </Button>
                    </a>
                  )}
                  {ytStatus.connections.length > 0 && (
                    <>
                      <Button size="sm" variant="secondary" loading={syncingYt} onClick={handleSyncAnalytics}>
                        <RefreshCw className="h-3.5 w-3.5" /> Sync 28-Day Analytics
                      </Button>
                      <Button size="sm" variant="outline" onClick={exportAnalyticsCsv}>
                        <Download className="h-3.5 w-3.5" /> Export CSV
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            )}

            {ytStatus.snapshots.length > 0 && (
              <Card>
                <h3 className="mb-3 text-sm font-semibold">Authorized Views Trend</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ytStatus.snapshots}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#272E3A" />
                      <XAxis dataKey="snapshot_date" stroke="#929BAA" fontSize={11} />
                      <YAxis stroke="#929BAA" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#171C26", borderColor: "#272E3A", fontSize: "12px" }}
                      />
                      <Area type="monotone" dataKey="views" stroke="#73D7C1" fill="#73D7C1" fillOpacity={0.18} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
