"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Tv,
  Film,
  FileText,
  Image as ImageIcon,
  Calendar,
  Compass,
  TrendingUp,
  Sparkles,
  Plus,
  ArrowUpRight,
  Activity
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal
} from "@/components/ui/primitives";
import { formatDateShort } from "@/lib/utils";
import type {
  AIUsageLogRecord,
  AnalyticsSnapshotRecord,
  ChannelRecord,
  ContentCalendarRecord,
  NicheResearchRecord,
  ScriptRecord,
  ThumbnailRecord,
  VideoIdeaRecord,
  WorkflowRecord
} from "@/lib/types";

export default function DashboardPage() {
  const { activeWorkspace, setProjectContextHint, notify } = useApp();
  const [channels, setChannels] = useState<ChannelRecord[]>([]);
  const [ideas, setIdeas] = useState<VideoIdeaRecord[]>([]);
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [thumbnails, setThumbnails] = useState<ThumbnailRecord[]>([]);
  const [calendar, setCalendar] = useState<ContentCalendarRecord[]>([]);
  const [research, setResearch] = useState<NicheResearchRecord[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowRecord[]>([]);
  const [usageLogs, setUsageLogs] = useState<AIUsageLogRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshotRecord[]>([]);
  const [monthlySpend, setMonthlySpend] = useState(0);
  const [newChannelOpen, setNewChannelOpen] = useState(false);
  const [channelForm, setChannelForm] = useState({
    name: "",
    niche: "",
    target_audience: "",
    publishing_cadence: "2x/week"
  });

  useEffect(() => {
    setProjectContextHint("Main Dashboard");
  }, [setProjectContextHint]);

  const loadDashboard = async () => {
    const [ch, id, sc, th, cal, res, wf, us, yt] = await Promise.all([
      fetch("/api/workspace-data/channels").then((r) => r.json()),
      fetch("/api/workspace-data/video_ideas").then((r) => r.json()),
      fetch("/api/workspace-data/scripts").then((r) => r.json()),
      fetch("/api/workspace-data/thumbnails").then((r) => r.json()),
      fetch("/api/workspace-data/content_calendar").then((r) => r.json()),
      fetch("/api/workspace-data/niche_research").then((r) => r.json()),
      fetch("/api/workspace-data/workflows").then((r) => r.json()),
      fetch("/api/ai/usage").then((r) => r.json()),
      fetch("/api/youtube/oauth").then((r) => r.json())
    ]);
    setChannels(ch.items || []);
    setIdeas(id.items || []);
    setScripts(sc.items || []);
    setThumbnails(th.items || []);
    setCalendar(cal.items || []);
    setResearch(res.items || []);
    setWorkflows(wf.items || []);
    setUsageLogs(us.recentLogs || []);
    setMonthlySpend(us.monthlySpendUsd || 0);
    setAnalytics(yt.snapshots || []);
  };

  useEffect(() => {
    if (activeWorkspace) {
      loadDashboard();
    }
  }, [activeWorkspace]);

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/workspace-data/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...channelForm, status: "planning" })
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not create channel", "error");
      return;
    }
    setNewChannelOpen(false);
    setChannelForm({ name: "", niche: "", target_audience: "", publishing_cadence: "2x/week" });
    notify("Channel added to workspace", "success");
    loadDashboard();
  };

  const quickActions = [
    { label: "Research a new niche", href: "/strategy?tab=niche", icon: Compass },
    { label: "Analyze a competitor", href: "/strategy?tab=competitors", icon: TrendingUp },
    { label: "Generate video ideas", href: "/strategy?tab=ideas", icon: Sparkles },
    { label: "Write a script", href: "/scripts", icon: FileText },
    { label: "Create thumbnail concept", href: "/thumbnails", icon: ImageIcon },
    { label: "Generate SEO metadata", href: "/growth", icon: ArrowUpRight },
    { label: "Create content calendar", href: "/growth?tab=calendar", icon: Calendar },
    { label: "Start a new channel", onClick: () => setNewChannelOpen(true), icon: Plus }
  ];

  // Build real monthly production chart from persisted workspace records
  const productionData = [
    { stage: "Ideas", count: ideas.length },
    { stage: "Scripts", count: scripts.length },
    { stage: "Thumbnails", count: thumbnails.length },
    { stage: "Scheduled", count: calendar.length },
    { stage: "Published", count: ideas.filter((i) => i.pipeline_stage === "published").length }
  ];

  // Unified timeline from real workspace items
  const timeline = [
    ...scripts.slice(0, 3).map((s) => ({
      id: `sc-${s.id}`,
      label: `Script: ${s.title}`,
      date: s.updated_at,
      tag: s.is_demo ? "Demo Template" : "Script"
    })),
    ...research.slice(0, 3).map((r) => ({
      id: `nr-${r.id}`,
      label: `Niche Research: ${r.niche_name}`,
      date: r.created_at,
      tag: "Research"
    })),
    ...usageLogs.slice(0, 4).map((u) => ({
      id: `ai-${u.id}`,
      label: `AI (${u.provider_slug}/${u.model_id}) • ${u.task_type}`,
      date: u.created_at,
      tag: u.status === "success" ? "AI Run" : "AI Error"
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <AppShell
      title="Operations Dashboard"
      description="Real-time overview of your channels, content production pipeline, AI usage, and connected channel metrics."
      actions={
        <>
          <Link href="/ai-studio">
            <Button variant="outline" size="sm">
              Configure AI Providers
            </Button>
          </Link>
          <Button size="sm" onClick={() => setNewChannelOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Channel
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {activeWorkspace?.is_demo && (
          <AlertBanner
            tone="info"
            title="Demo Workspace Active"
            message="Starter items marked DEMO are illustrative templates. Create your own workspace or add channels, scripts, and AI keys to store live production data."
            action={
              <Link href="/ai-studio">
                <Button size="sm" variant="outline">
                  AI Setup
                </Button>
              </Link>
            }
          />
        )}

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>YouTube Channels</span>
              <Tv className="h-4 w-4 text-[#B8A0FF]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{channels.length}</p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {channels.filter((c) => c.status === "active").length} active
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Videos in Pipeline</span>
              <Film className="h-4 w-4 text-[#73D7C1]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{ideas.length}</p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {ideas.filter((i) => i.pipeline_stage === "published").length} published
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Scripts Generated</span>
              <FileText className="h-4 w-4 text-[#B8A0FF]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{scripts.length}</p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {thumbnails.length} thumbnails created
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Monthly AI Spend</span>
              <Sparkles className="h-4 w-4 text-[#73D7C1]" />
            </div>
            <p className="mt-2 text-2xl font-semibold">${monthlySpend.toFixed(4)}</p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {usageLogs.length} recent requests
            </p>
          </Card>
        </div>

        {/* 8 Quick Actions */}
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Quick Actions</h2>
            <span className="text-[11px] text-[var(--text-secondary)]">8 core creator workflows</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              if (qa.onClick) {
                return (
                  <button
                    key={qa.label}
                    type="button"
                    onClick={qa.onClick}
                    className="flex items-center gap-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-left text-xs font-medium transition-colors hover:border-[#B8A0FF]/50"
                  >
                    <Icon className="h-4 w-4 text-[#B8A0FF]" />
                    <span>{qa.label}</span>
                  </button>
                );
              }
              return (
                <Link
                  key={qa.label}
                  href={qa.href!}
                  className="flex items-center gap-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs font-medium transition-colors hover:border-[#B8A0FF]/50"
                >
                  <Icon className="h-4 w-4 text-[#73D7C1]" />
                  <span>{qa.label}</span>
                </Link>
              );
            })}
          </div>
        </Card>

        {/* Charts + Channel Performance */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Content Production Snapshot</h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Live counts from your workspace database
                </p>
              </div>
              <Link href="/automation" className="text-xs text-[var(--accent-primary)] hover:underline">
                Open Kanban
              </Link>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#272E3A" />
                  <XAxis dataKey="stage" stroke="#929BAA" fontSize={11} />
                  <YAxis stroke="#929BAA" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#171C26",
                      borderColor: "#272E3A",
                      fontSize: "12px"
                    }}
                  />
                  <Bar dataKey="count" fill="#B8A0FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Connected Channel Performance</h2>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Authorized YouTube Analytics API data only
                </p>
              </div>
              <Link href="/growth" className="text-xs text-[var(--accent-secondary)] hover:underline">
                YouTube OAuth
              </Link>
            </div>
            {analytics.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No YouTube Analytics Connected Yet"
                description="CREATOR OS never displays fabricated channel analytics. Connect your Google YouTube account in Growth to sync real views, watch time, and subscriber metrics."
                action={
                  <Link href="/growth">
                    <Button size="sm" variant="outline">
                      Connect YouTube Channel
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2 text-xs">
                {analytics.slice(-5).map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2"
                  >
                    <span>{snap.snapshot_date}</span>
                    <span className="font-mono">
                      {snap.views.toLocaleString()} views • {snap.watch_time_hours}h watch time
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Bottom 3 Columns: Schedule, Workflows & Timeline */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Upcoming Schedule</h2>
              <Link href="/growth?tab=calendar" className="text-xs text-[var(--accent-primary)]">
                Calendar
              </Link>
            </div>
            {calendar.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No scheduled uploads yet.</p>
            ) : (
              <div className="space-y-2">
                {calendar.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium truncate">{item.title}</span>
                      {item.is_demo && <Badge variant="demo">DEMO</Badge>}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {item.scheduled_date} • {item.scheduled_time} • {item.production_status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Active Automation Workflows</h2>
              <Link href="/automation" className="text-xs text-[var(--accent-primary)]">
                Manage
              </Link>
            </div>
            <div className="space-y-2">
              {workflows.slice(0, 4).map((wf) => (
                <div
                  key={wf.id}
                  className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{wf.name}</span>
                    <Badge variant={wf.is_active ? "mint" : "neutral"}>
                      {wf.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Chain: {wf.agent_chain.join(" → ")}
                  </p>
                </div>
              ))}
              {workflows.length === 0 && (
                <p className="text-xs text-[var(--text-secondary)]">No workflows created yet.</p>
              )}
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Activity className="h-4 w-4 text-[#B8A0FF]" />
                Unified Activity Timeline
              </h2>
            </div>
            <div className="space-y-2">
              {timeline.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-2 text-xs"
                >
                  <span className="truncate">{item.label}</span>
                  <span className="shrink-0 text-[10px] text-[var(--text-secondary)]">
                    {formatDateShort(item.date)}
                  </span>
                </div>
              ))}
              {timeline.length === 0 && (
                <p className="text-xs text-[var(--text-secondary)]">Activity appears as you work.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={newChannelOpen}
        onClose={() => setNewChannelOpen(false)}
        title="Start a New YouTube Channel"
        description="Channels belong to the active workspace and respect your plan channel quota."
      >
        <form onSubmit={handleCreateChannel} className="space-y-3.5">
          <div>
            <Label>Channel Name</Label>
            <Input
              required
              value={channelForm.name}
              onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
              placeholder="Deep Archive Mysteries"
            />
          </div>
          <div>
            <Label>Core Niche</Label>
            <Input
              required
              value={channelForm.niche}
              onChange={(e) => setChannelForm({ ...channelForm, niche: e.target.value })}
              placeholder="Maritime & Aviation Documentaries"
            />
          </div>
          <div>
            <Label>Target Audience</Label>
            <Input
              value={channelForm.target_audience}
              onChange={(e) => setChannelForm({ ...channelForm, target_audience: e.target.value })}
              placeholder="Long-form documentary viewers 25-54"
            />
          </div>
          <div>
            <Label>Publishing Cadence</Label>
            <Input
              value={channelForm.publishing_cadence}
              onChange={(e) => setChannelForm({ ...channelForm, publishing_cadence: e.target.value })}
              placeholder="2x/week"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNewChannelOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Channel</Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
