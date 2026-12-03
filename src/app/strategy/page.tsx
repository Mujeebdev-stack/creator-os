"use client";

import React, { useEffect, useState } from "react";
import { Compass, Users, Target, DollarSign, Brain, Flame, Sparkles, Trash2, Search } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import { VIRAL_FRAMEWORKS } from "@/lib/constants/studio";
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
  ChannelRecord,
  ChannelStrategyRecord,
  CompetitorRecord,
  NicheResearchRecord,
  VideoIdeaRecord
} from "@/lib/types";

const MONETIZATION_MODELS = [
  { name: "AdSense", note: "Long-form RPM & Shorts revenue sharing once YPP eligible." },
  { name: "Affiliate Marketing", note: "High-intent software, gear, or book links in pinned comments & descriptions." },
  { name: "Sponsorships", note: "Dedicated 45-90s integrations aligned with audience demographics." },
  { name: "Digital Products", note: "Notion templates, spreadsheets, field guides, or prompt packs." },
  { name: "Courses", note: "Structured cohort or self-paced curriculum." },
  { name: "Memberships", note: "YouTube Channel Memberships or Patreon bonus episodes." },
  { name: "Merchandise", note: "Niche-relevant physical prints or apparel." },
  { name: "Email Funnels", note: "Lead magnet newsletter insulating traffic from algorithm swings." },
  { name: "Community Products", note: "Paid Discord/Circle peer groups and live Q&A." }
];

export default function StrategyPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();

  const channels = useWorkspaceCollection<ChannelRecord>("channels");
  const niches = useWorkspaceCollection<NicheResearchRecord>("niche_research");
  const competitors = useWorkspaceCollection<CompetitorRecord>("competitors");
  const strategies = useWorkspaceCollection<ChannelStrategyRecord>("channel_strategies");
  const ideas = useWorkspaceCollection<VideoIdeaRecord>("video_ideas");

  const [activeTab, setActiveTab] = useState("niche");

  // 6.1 Niche Research Form
  const [nicheQuery, setNicheQuery] = useState("");
  const [classification, setClassification] = useState<"evergreen" | "trending" | "hybrid">("evergreen");

  // 6.2 Competitor Research Form
  const [compInput, setCompInput] = useState("");
  const [compNotes, setCompNotes] = useState("");
  const [lookingUpYt, setLookingUpYt] = useState(false);

  // 6.3 Content Positioning Form
  const [posForm, setPosForm] = useState({
    channel_id: "",
    channel_identity: "",
    target_audience: "",
    content_promise: "",
    tone_of_voice: "Investigative, calm, authoritative",
    visual_identity: "Dark editorial maps, archival overlays, crisp sans-serif callouts",
    video_format: "10-16 min faceless documentary",
    usp: "",
    publishing_frequency: "2x/week"
  });

  // Video Ideas generator
  const [ideaPrompt, setIdeaPrompt] = useState("");

  useEffect(() => {
    setProjectContextHint("Channel Strategy & Niche Research");
  }, [setProjectContextHint]);

  const handleGenerateNiche = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nicheQuery.trim()) return;
    const res = await runAI("niche_report", {
      niche_idea: nicheQuery,
      preferred_classification: classification
    });
    if (!res?.structured) return;
    const s = res.structured as Partial<NicheResearchRecord>;
    await niches.createItem({
      niche_name: s.niche_name || nicheQuery,
      sub_niche: s.sub_niche || "",
      micro_niche: s.micro_niche || "",
      classification: s.classification || classification,
      audience_demand_notes: s.audience_demand_notes || "",
      competition_notes: s.competition_notes || "",
      monetization_potential: s.monetization_potential || "",
      content_difficulty: s.content_difficulty || "medium",
      production_complexity: s.production_complexity || "medium",
      long_form_vs_shorts: s.long_form_vs_shorts || "",
      data_source_label: "ai_estimate",
      report_json: s.report_json || {}
    });
    setNicheQuery("");
  };

  const handleLookupAndSaveCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compInput.trim()) return;
    setLookingUpYt(true);
    let publicData: Record<string, unknown> | null = null;

    try {
      const ytRes = await fetch("/api/youtube/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup_public_channel", query: compInput })
      });
      if (ytRes.ok) {
        const ytJson = await ytRes.json();
        publicData = ytJson.channel;
        notify("Fetched public YouTube channel data via YouTube Data API v3", "success");
      }
    } catch {
      // Optional public API lookup
    } finally {
      setLookingUpYt(false);
    }

    const aiRes = await runAI("competitor_analysis", {
      competitor_input: compInput,
      public_api_data: publicData,
      user_observations: compNotes
    });

    const parsed = (aiRes?.structured || {}) as Record<string, unknown>;
    await competitors.createItem({
      competitor_name:
        String((publicData as { competitor_name?: string } | null)?.competitor_name || compInput),
      youtube_channel_url: compInput.startsWith("http") ? compInput : null,
      youtube_channel_id:
        (publicData as { youtube_channel_id?: string } | null)?.youtube_channel_id || null,
      description: String(parsed.description || (publicData as { description?: string } | null)?.description || compNotes),
      publishing_frequency: String(parsed.publishing_frequency || "Check public uploads"),
      avg_video_length: String(parsed.avg_video_length || "Varies"),
      title_patterns: Array.isArray(parsed.title_patterns) ? (parsed.title_patterns as string[]) : [],
      thumbnail_patterns: Array.isArray(parsed.thumbnail_patterns) ? (parsed.thumbnail_patterns as string[]) : [],
      content_gaps: Array.isArray(parsed.content_gaps) ? (parsed.content_gaps as string[]) : [],
      public_stats: ((publicData as { public_stats?: CompetitorRecord["public_stats"] } | null)?.public_stats) || {},
      data_source: publicData ? "youtube_public_api" : aiRes ? "ai_analysis" : "manual",
      analysis_json: parsed
    });
    setCompInput("");
    setCompNotes("");
  };

  const handleBuildPositioning = async (e: React.FormEvent) => {
    e.preventDefault();
    const aiRes = await runAI("channel_strategy", posForm);
    const parsed = (aiRes?.structured || {}) as Record<string, unknown>;
    await strategies.createItem({
      channel_id: posForm.channel_id || null,
      channel_identity: posForm.channel_identity,
      target_audience: posForm.target_audience,
      content_promise: posForm.content_promise,
      tone_of_voice: posForm.tone_of_voice,
      visual_identity: posForm.visual_identity,
      video_format: posForm.video_format,
      usp: posForm.usp,
      publishing_frequency: posForm.publishing_frequency,
      monetization_models: Array.isArray(parsed.monetization_models)
        ? (parsed.monetization_models as string[])
        : ["AdSense", "Sponsorships", "Digital Products"],
      audience_psychology:
        (parsed.audience_psychology as Record<string, string>) || {
          ethical_guardrails: "Avoid deceptive claims and misleading packaging."
        },
      viral_frameworks: Array.isArray(parsed.recommended_frameworks)
        ? (parsed.recommended_frameworks as string[])
        : ["Curiosity Gap", "Documentary Storytelling"],
      positioning_doc_md:
        String(
          parsed.positioning_doc_md ||
            `# ${posForm.channel_identity}\n**Audience:** ${posForm.target_audience}\n**Promise:** ${posForm.content_promise}\n**USP:** ${posForm.usp}`
        )
    });
  };

  const handleGenerateIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runAI("video_ideas", {
      topic_or_niche: ideaPrompt,
      channels: channels.items.map((c) => c.name)
    });
    const list = (res?.structured as { ideas?: Array<Partial<VideoIdeaRecord>> } | null)?.ideas;
    if (Array.isArray(list)) {
      for (const idea of list) {
        await ideas.createItem({
          title: idea.title || "Untitled Idea",
          angle: idea.angle || "",
          target_audience: idea.target_audience || "",
          video_type: idea.video_type === "shorts" ? "shorts" : "long_form",
          framework: idea.framework || "Curiosity Gap",
          pipeline_stage: "ideas",
          priority: "medium"
        });
      }
      setIdeaPrompt("");
    }
  };

  return (
    <AppShell
      title="Channel Strategy & Research"
      description="Niche discovery, public competitor gap analysis, positioning documents, monetization models, and viral frameworks."
    >
      <div className="space-y-5">
        <Tabs
          active={activeTab}
          onChange={setActiveTab}
          items={[
            { id: "niche", label: "6.1 Niche Selection", count: niches.items.length },
            { id: "competitors", label: "6.2 Competitor Research", count: competitors.items.length },
            { id: "positioning", label: "6.3 Content Positioning", count: strategies.items.length },
            { id: "monetization", label: "6.4 Monetization & 6.5 Psychology" },
            { id: "frameworks", label: "6.6 Viral Frameworks", count: VIRAL_FRAMEWORKS.length },
            { id: "ideas", label: "Video Ideas", count: ideas.items.length }
          ]}
        />

        {activeTab === "niche" && (
          <div className="space-y-4">
            <AlertBanner
              tone="info"
              title="Data Integrity Policy"
              message="CREATOR OS never fabricates search volume, CPM, RPM, or exact competition scores. AI-generated niche reports are clearly badged as AI ESTIMATES."
            />
            <Card>
              <form onSubmit={handleGenerateNiche} className="grid gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <Label>Niche / Sub-Niche / Topic to Evaluate</Label>
                  <Input
                    required
                    value={nicheQuery}
                    onChange={(e) => setNicheQuery(e.target.value)}
                    placeholder="e.g., Maritime engineering disasters, Ancient urban planning..."
                  />
                </div>
                <div>
                  <Label>Demand Profile</Label>
                  <Select
                    value={classification}
                    onChange={(e) => setClassification(e.target.value as "evergreen" | "trending" | "hybrid")}
                  >
                    <option value="evergreen">Evergreen</option>
                    <option value="trending">Trending</option>
                    <option value="hybrid">Hybrid</option>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" loading={generating} className="w-full">
                    <Sparkles className="h-3.5 w-3.5" /> Generate Niche Report
                  </Button>
                </div>
              </form>
            </Card>

            {niches.items.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No Niche Reports Saved"
                description="Run a niche evaluation above using any configured AI provider to build structured sub-niche & micro-niche reports."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {niches.items.map((n) => (
                  <Card key={n.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">{n.niche_name}</h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Sub: {n.sub_niche || "—"} • Micro: {n.micro_niche || "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="warn">{n.data_source_label.toUpperCase()}</Badge>
                        <Badge variant="accent">{n.classification}</Badge>
                        <button
                          type="button"
                          onClick={() => niches.deleteItem(n.id)}
                          className="rounded p-1 text-[var(--text-secondary)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded bg-[var(--bg-secondary)] p-2">
                        <span className="text-[10px] text-[var(--text-secondary)]">Difficulty</span>
                        <p className="font-medium capitalize">{n.content_difficulty}</p>
                      </div>
                      <div className="rounded bg-[var(--bg-secondary)] p-2">
                        <span className="text-[10px] text-[var(--text-secondary)]">Production Complexity</span>
                        <p className="font-medium capitalize">{n.production_complexity}</p>
                      </div>
                    </div>
                    {n.report_json?.suggested_positioning && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">Positioning: </strong>
                        {n.report_json.suggested_positioning}
                      </p>
                    )}
                    {n.report_json?.content_opportunities && n.report_json.content_opportunities.length > 0 && (
                      <ul className="list-disc pl-4 text-xs text-[var(--text-secondary)] space-y-1">
                        {n.report_json.content_opportunities.slice(0, 3).map((op, i) => (
                          <li key={i}>{op}</li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "competitors" && (
          <div className="space-y-4">
            <AlertBanner
              tone="info"
              title="Public YouTube Data Only"
              message="Configure YOUTUBE_API_KEY in AI Studio to pull real public subscriber/view counts and recent upload titles. Private Studio analytics are never claimed."
            />
            <Card>
              <form onSubmit={handleLookupAndSaveCompetitor} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <Label>YouTube Channel URL, Handle (@name), Channel ID, or Name</Label>
                    <Input
                      required
                      value={compInput}
                      onChange={(e) => setCompInput(e.target.value)}
                      placeholder="https://youtube.com/@kurzgesagt or UC... or Channel Name"
                    />
                  </div>
                  <div>
                    <Label>Observed Patterns / Notes (Optional)</Label>
                    <Input
                      value={compNotes}
                      onChange={(e) => setCompNotes(e.target.value)}
                      placeholder="14-minute explainers, minimalist vector thumbnails, uploads biweekly"
                    />
                  </div>
                </div>
                <Button type="submit" loading={lookingUpYt || generating}>
                  <Search className="h-3.5 w-3.5" /> Analyze & Save Competitor Profile
                </Button>
              </form>
            </Card>

            {competitors.items.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No Competitor Profiles Yet"
                description="Analyze competitor channels to compare title patterns, thumbnail positioning, and content gaps side-by-side."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {competitors.items.map((c) => (
                  <Card key={c.id} className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-sm font-semibold">{c.competitor_name}</h3>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Source: {c.data_source} • Cadence: {c.publishing_frequency || "—"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => competitors.deleteItem(c.id)}
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {c.public_stats?.subscriber_count !== undefined && (
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        <Badge variant="mint">
                          Subs: {c.public_stats.subscriber_count?.toLocaleString() ?? "Hidden"}
                        </Badge>
                        <Badge variant="neutral">
                          Views: {c.public_stats.view_count?.toLocaleString() ?? "—"}
                        </Badge>
                        <Badge variant="neutral">
                          Videos: {c.public_stats.video_count?.toLocaleString() ?? "—"}
                        </Badge>
                      </div>
                    )}
                    {c.content_gaps.length > 0 && (
                      <div className="text-xs">
                        <p className="font-medium text-[#73D7C1]">Identified Content Gaps</p>
                        <ul className="mt-1 list-disc pl-4 text-[var(--text-secondary)]">
                          {c.content_gaps.slice(0, 4).map((g, idx) => (
                            <li key={idx}>{g}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "positioning" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Target className="h-4 w-4 text-[#B8A0FF]" /> Channel Positioning Builder
              </h2>
              <form onSubmit={handleBuildPositioning} className="space-y-3">
                <div>
                  <Label>Associated Channel (Optional)</Label>
                  <Select
                    value={posForm.channel_id}
                    onChange={(e) => setPosForm({ ...posForm, channel_id: e.target.value })}
                  >
                    <option value="">Workspace-wide strategy</option>
                    {channels.items.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Channel Identity</Label>
                  <Input
                    required
                    value={posForm.channel_identity}
                    onChange={(e) => setPosForm({ ...posForm, channel_identity: e.target.value })}
                    placeholder="Calm, evidence-driven documentaries on hidden global systems"
                  />
                </div>
                <div>
                  <Label>Target Audience</Label>
                  <Input
                    required
                    value={posForm.target_audience}
                    onChange={(e) => setPosForm({ ...posForm, target_audience: e.target.value })}
                    placeholder="Professionals & curious learners 24-45"
                  />
                </div>
                <div>
                  <Label>Content Promise & USP</Label>
                  <Textarea
                    required
                    value={posForm.content_promise}
                    onChange={(e) => setPosForm({ ...posForm, content_promise: e.target.value })}
                    placeholder="Every episode unpacks one complex failure using primary engineering archives in under 15 minutes."
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Tone of Voice</Label>
                    <Input
                      value={posForm.tone_of_voice}
                      onChange={(e) => setPosForm({ ...posForm, tone_of_voice: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Publishing Frequency</Label>
                    <Input
                      value={posForm.publishing_frequency}
                      onChange={(e) => setPosForm({ ...posForm, publishing_frequency: e.target.value })}
                    />
                  </div>
                </div>
                <Button type="submit" loading={generating}>
                  <Sparkles className="h-3.5 w-3.5" /> Generate & Save Positioning Doc
                </Button>
              </form>
            </Card>

            <div className="space-y-3">
              {strategies.items.map((st) => (
                <Card key={st.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{st.channel_identity}</h3>
                    <button
                      type="button"
                      onClick={() => strategies.deleteItem(st.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap">
                    {st.positioning_doc_md}
                  </p>
                </Card>
              ))}
              {strategies.items.length === 0 && (
                <EmptyState
                  icon={Target}
                  title="No Positioning Documents"
                  description="Fill out the positioning builder to generate a reusable channel strategy blueprint."
                />
              )}
            </div>
          </div>
        )}

        {activeTab === "monetization" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <DollarSign className="h-4 w-4 text-[#73D7C1]" /> 9 Faceless Monetization Models
              </h2>
              <div className="space-y-2">
                {MONETIZATION_MODELS.map((m) => (
                  <div
                    key={m.name}
                    className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">{m.name}</p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{m.note}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Brain className="h-4 w-4 text-[#B8A0FF]" /> Ethical Audience Psychology Matrix
              </h2>
              <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                {[
                  ["Curiosity & Open Loops", "Pose clear, answerable questions and resolve every open loop inside the video."],
                  ["Information Gaps", "Highlight what is counter-intuitive without misrepresenting facts or data."],
                  ["Surprise & Pattern Interrupts", "Shift visual framing or perspective at natural narrative turns."],
                  ["Emotional Connection & Stakes", "Ground abstract topics in human decisions, trade-offs, and consequences."],
                  ["Viewer Objections", "Address skepticism early with transparent sources and nuanced disclaimers."]
                ].map(([title, body]) => (
                  <div key={title} className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5">
                    <p className="font-semibold text-[var(--text-primary)]">{title}</p>
                    <p className="mt-0.5">{body}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === "frameworks" && (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {VIRAL_FRAMEWORKS.map((fw) => (
              <Card key={fw.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#B8A0FF]" />
                  <h3 className="text-sm font-semibold">{fw.name}</h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{fw.summary}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {fw.structure.map((beat, i) => (
                    <Badge key={i} variant="neutral">
                      {i + 1}. {beat}
                    </Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}

        {activeTab === "ideas" && (
          <div className="space-y-4">
            <Card>
              <form onSubmit={handleGenerateIdeas} className="flex flex-col gap-3 sm:flex-row">
                <Input
                  required
                  value={ideaPrompt}
                  onChange={(e) => setIdeaPrompt(e.target.value)}
                  placeholder="Topic, angle, or niche to generate 6 high-retention video ideas..."
                />
                <Button type="submit" loading={generating} className="shrink-0">
                  <Sparkles className="h-3.5 w-3.5" /> Generate Ideas
                </Button>
              </form>
            </Card>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {ideas.items.map((idea) => (
                <Card key={idea.id} className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{idea.title}</h3>
                    <button
                      type="button"
                      onClick={() => ideas.deleteItem(idea.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{idea.angle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="accent">{idea.pipeline_stage}</Badge>
                    <Badge variant="neutral">{idea.video_type}</Badge>
                    {idea.is_demo && <Badge variant="demo">DEMO</Badge>}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
