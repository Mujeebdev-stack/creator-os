"use client";

import React, { useEffect, useState } from "react";
import {
  FileText,
  Sparkles,
  History,
  Copy,
  Download,
  Star,
  Plus,
  Trash2,
  Upload,
  Check
} from "lucide-react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { jsPDF } from "jspdf";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import { STORY_STRUCTURES } from "@/lib/constants/studio";
import { downloadBlobFile } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Modal,
  Select,
  Tabs,
  Textarea
} from "@/components/ui/primitives";
import type { ChannelRecord, HookRecord, ScriptRecord, ScriptVersionRecord } from "@/lib/types";

const CTA_TEMPLATES = [
  { type: "Subscribers", text: "If this breakdown saved you hours of research, subscribe for our next weekly deep dive." },
  { type: "Comments", text: "Which turning point surprised you most? Drop your perspective in the comments below." },
  { type: "Likes", text: "Tap like if you want more evidence-backed documentaries like this in your feed." },
  { type: "Related Videos", text: "Next, watch how this exact design flaw played out in our follow-up investigation on screen." },
  { type: "Playlists", text: "We grouped the complete 6-part engineering series in the playlist linked below." },
  { type: "Affiliate Products", text: "Check the pinned resource link below (affiliate disclosure: we may earn a small commission)." },
  { type: "Digital Products", text: "Download our complete research checklist and timeline template in the description." },
  { type: "Email Lists", text: "Join our weekly creator briefing in the description for source archives and episode notes." }
];

export default function ScriptsPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();

  const scripts = useWorkspaceCollection<ScriptRecord>("scripts");
  const hooks = useWorkspaceCollection<HookRecord>("hooks");
  const channels = useWorkspaceCollection<ChannelRecord>("channels");

  const [tab, setTab] = useState("writer");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [versions, setVersions] = useState<ScriptVersionRecord[]>([]);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "idle">("idle");

  // Script Writer Inputs
  const [form, setForm] = useState({
    title: "",
    topic: "",
    channel_id: "",
    target_audience: "Curious long-form viewers",
    language: "English",
    duration_minutes: 10,
    video_type: "long_form" as "long_form" | "shorts",
    tone: "Documentary",
    storytelling_style: "Documentary storytelling",
    target_word_count: 1500,
    research_sources: "",
    cta_objective: "Subscribers"
  });

  const [editorText, setEditorText] = useState("");
  const [editorTitle, setEditorTitle] = useState("");
  const [hookSearch, setHookSearch] = useState("");
  const [hookCategory, setHookCategory] = useState("all");
  const [hookTopic, setHookTopic] = useState("");
  const [transcriptText, setTranscriptText] = useState("");
  const [mineTopic, setMineTopic] = useState("");
  const [mineResult, setMineResult] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setProjectContextHint("Script Writing & Hook Library");
  }, [setProjectContextHint]);

  const activeScript = scripts.items.find((s) => s.id === selectedId) || scripts.items[0] || null;

  const activeScriptId = activeScript?.id;
  const activeScriptTitle = activeScript?.title;
  const activeScriptContent = activeScript?.content_md;

  useEffect(() => {
    if (activeScriptId && activeScriptTitle !== undefined && activeScriptContent !== undefined) {
      setSelectedId(activeScriptId);
      setEditorTitle(activeScriptTitle);
      setEditorText(activeScriptContent);
    }
  }, [activeScriptId, activeScriptTitle, activeScriptContent]);

  // Debounced Autosave
  const updateScriptRef = scripts.updateItem;
  useEffect(() => {
    if (!activeScriptId) return;
    if (editorText === activeScriptContent && editorTitle === activeScriptTitle) return;
    setSaveState("saving");
    const timer = setTimeout(async () => {
      await updateScriptRef(activeScriptId, {
        title: editorTitle,
        content_md: editorText
      });
      setSaveState("saved");
    }, 900);
    return () => clearTimeout(timer);
  }, [activeScriptId, activeScriptTitle, activeScriptContent, editorText, editorTitle, updateScriptRef]);

  const loadVersions = async (scriptId: string) => {
    const res = await fetch(`/api/scripts/${scriptId}/versions`);
    if (res.ok) {
      const data = await res.json();
      setVersions(data.versions || []);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!activeScript) return;
    const res = await fetch(`/api/scripts/${activeScript.id}/versions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editorTitle,
        content_md: editorText,
        change_summary: "Manual snapshot"
      })
    });
    if (res.ok) {
      notify("Version snapshot saved", "success");
      await loadVersions(activeScript.id);
    }
  };

  const handleGenerateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await runAI("script_full", form, { channelId: form.channel_id || null });
    if (!res?.structured) return;
    const s = res.structured as Partial<ScriptRecord>;
    const created = await scripts.createItem({
      ...form,
      title: form.title || s.title_suggestions?.[0] || form.topic,
      title_suggestions: s.title_suggestions || [],
      opening_hooks: s.opening_hooks || [],
      content_md: s.content_md || res.text,
      scene_breakdown: s.scene_breakdown || [],
      retention_loops: s.retention_loops || [],
      ending_cta: s.ending_cta || "",
      status: "draft"
    });
    if (created) {
      setSelectedId(created.id);
      setEditorTitle(created.title);
      setEditorText(created.content_md);
    }
  };

  const handleCreateBlankScript = async () => {
    const created = await scripts.createItem({
      title: form.title || "Untitled Faceless Script",
      topic: form.topic || "General",
      target_audience: form.target_audience,
      language: form.language,
      duration_minutes: form.duration_minutes,
      video_type: form.video_type,
      tone: form.tone,
      storytelling_style: form.storytelling_style,
      target_word_count: form.target_word_count,
      cta_objective: form.cta_objective,
      content_md: "# Cold Open\n\n# Act 1\n\n# Act 2\n\n# Closing CTA\n",
      status: "draft"
    });
    if (created) {
      setSelectedId(created.id);
    }
  };

  const handleInlineAction = async (action: string) => {
    if (!editorText.trim()) return;
    const res = await runAI("script_action", {
      action,
      tone: activeScript?.tone || form.tone,
      selection: editorText
    });
    if (res?.text) {
      setEditorText(res.text);
      notify(`Applied "${action}"`, "success");
    }
  };

  const exportTxt = () => {
    downloadBlobFile(`${editorTitle || "script"}.txt`, `${editorTitle}\n\n${editorText}`, "text/plain");
  };

  const exportDocx = async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ children: [new TextRun({ text: editorTitle || "Script", bold: true, size: 32 })] }),
            ...editorText.split("\n").map(
              (line) => new Paragraph({ children: [new TextRun({ text: line, size: 24 })] })
            )
          ]
        }
      ]
    });
    const blob = await Packer.toBlob(doc);
    downloadBlobFile(`${editorTitle || "script"}.docx`, blob, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  };

  const exportPdf = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setFontSize(16);
    doc.text(editorTitle || "Creator OS Script", 40, 48);
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(editorText, 515);
    let y = 80;
    for (const line of lines) {
      if (y > 780) {
        doc.addPage();
        y = 48;
      }
      doc.text(line, 40, y);
      y += 16;
    }
    doc.save(`${editorTitle || "script"}.pdf`);
  };

  const handleGenerateHooks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hookTopic.trim()) return;
    const res = await runAI("hooks_generate", { topic: hookTopic, category: hookCategory });
    const list = (res?.structured as { hooks?: Array<Partial<HookRecord>> } | null)?.hooks;
    if (Array.isArray(list)) {
      for (const h of list) {
        await hooks.createItem({
          category: h.category || "curiosity",
          hook_text: h.hook_text || "",
          score_clarity: h.score_clarity ?? 8.5,
          score_relevance: h.score_relevance ?? 8.5,
          score_curiosity: h.score_curiosity ?? 8.5,
          score_credibility: h.score_credibility ?? 8.5,
          notes: h.notes || ""
        });
      }
      setHookTopic("");
    }
  };

  const handleMineTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcriptText.trim()) return;
    const res = await runAI("script_mine", {
      transcript: transcriptText,
      new_topic: mineTopic || "Original topic"
    });
    if (res?.structured) {
      setMineResult(res.structured);
    }
  };

  const handleTranscriptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      notify("Transcript file exceeds 1MB limit", "error");
      return;
    }
    const text = await file.text();
    setTranscriptText(text);
  };

  const filteredHooks = hooks.items.filter(
    (h) =>
      (hookCategory === "all" || h.category === hookCategory) &&
      h.hook_text.toLowerCase().includes(hookSearch.toLowerCase())
  );

  return (
    <AppShell
      title="Script Writing Studio"
      description="Hook library, 9 story structures, retention loops, CTA templates, ethical transcript mining, and full script editor with DOCX/PDF export."
      actions={
        <Button size="sm" variant="outline" onClick={handleCreateBlankScript}>
          <Plus className="h-3.5 w-3.5" /> New Blank Script
        </Button>
      }
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "writer", label: "7.6 Script Writer", count: scripts.items.length },
            { id: "hooks", label: "7.1 Hook Library", count: hooks.items.length },
            { id: "structures", label: "7.2 Structures & 7.4 CTAs" },
            { id: "mining", label: "7.5 Competitor Script Mining" }
          ]}
        />

        {tab === "writer" && (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left Panel: Generator & Saved Scripts */}
            <div className="space-y-4 lg:col-span-4">
              <Card>
                <h2 className="mb-3 text-sm font-semibold">AI Script Generator</h2>
                <form onSubmit={handleGenerateScript} className="space-y-2.5 text-xs">
                  <div>
                    <Label>Topic</Label>
                    <Input
                      required
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      placeholder="Why the 1979 Fastnet Race Changed Sailing"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Channel</Label>
                      <Select
                        value={form.channel_id}
                        onChange={(e) => setForm({ ...form, channel_id: e.target.value })}
                      >
                        <option value="">Any channel</option>
                        {channels.items.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Language</Label>
                      <Select
                        value={form.language}
                        onChange={(e) => setForm({ ...form, language: e.target.value })}
                      >
                        <option>English</option>
                        <option>Urdu</option>
                        <option>Roman Urdu</option>
                        <option>Hindi</option>
                        <option>Spanish</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Duration (min)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={120}
                        value={form.duration_minutes}
                        onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <Label>Target Words</Label>
                      <Input
                        type="number"
                        min={100}
                        max={15000}
                        value={form.target_word_count}
                        onChange={(e) => setForm({ ...form, target_word_count: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Tone</Label>
                      <Input
                        value={form.tone}
                        onChange={(e) => setForm({ ...form, tone: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>CTA Objective</Label>
                      <Select
                        value={form.cta_objective}
                        onChange={(e) => setForm({ ...form, cta_objective: e.target.value })}
                      >
                        {CTA_TEMPLATES.map((c) => (
                          <option key={c.type}>{c.type}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Storytelling Style</Label>
                    <Select
                      value={form.storytelling_style}
                      onChange={(e) => setForm({ ...form, storytelling_style: e.target.value })}
                    >
                      {STORY_STRUCTURES.map((s) => (
                        <option key={s.id}>{s.name}</option>
                      ))}
                    </Select>
                  </div>
                  <Button type="submit" loading={generating} className="w-full">
                    <Sparkles className="h-3.5 w-3.5" /> Generate Complete Script Package
                  </Button>
                </form>
              </Card>

              <Card>
                <h2 className="mb-2.5 text-sm font-semibold">Saved Scripts</h2>
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {scripts.items.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-md border p-2 text-xs ${
                        activeScript?.id === s.id
                          ? "border-[#B8A0FF]/50 bg-[#B8A0FF]/10"
                          : "border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.title}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">
                          {s.word_count} words • {s.language}
                          {s.is_demo ? " • DEMO" : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          scripts.deleteItem(s.id);
                        }}
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right Panel: Rich Editor & Breakdown */}
            <div className="space-y-4 lg:col-span-8">
              {activeScript ? (
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#B8A0FF]" />
                      <span className="text-xs text-[var(--text-secondary)]">
                        {saveState === "saving" ? (
                          "Autosaving..."
                        ) : saveState === "saved" ? (
                          <span className="inline-flex items-center gap-1 text-[#73D7C1]">
                            <Check className="h-3 w-3" /> Autosaved
                          </span>
                        ) : (
                          `${editorText.trim().split(/\s+/).filter(Boolean).length} words`
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await loadVersions(activeScript.id);
                          setVersionsOpen(true);
                        }}
                      >
                        <History className="h-3.5 w-3.5" /> Versions
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleSaveSnapshot}>
                        Snapshot
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(editorText);
                          notify("Script copied to clipboard", "success");
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </Button>
                      <Button size="sm" variant="outline" onClick={exportTxt}>
                        <Download className="h-3.5 w-3.5" /> TXT
                      </Button>
                      <Button size="sm" variant="outline" onClick={exportDocx}>
                        DOCX
                      </Button>
                      <Button size="sm" variant="outline" onClick={exportPdf}>
                        PDF
                      </Button>
                    </div>
                  </div>

                  <Input
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    className="text-base font-semibold"
                    placeholder="Script Title"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ["Rewrite", "rewrite"],
                      ["Expand", "expand_paragraph"],
                      ["Shorten", "shorten_paragraph"],
                      ["Improve Hook", "improve_hook"],
                      ["Change Tone", "change_tone"],
                      ["Alternatives", "generate_alternatives"]
                    ].map(([label, act]) => (
                      <Button
                        key={act}
                        size="sm"
                        variant="ghost"
                        disabled={generating}
                        onClick={() => handleInlineAction(act)}
                        className="border border-[var(--border-color)] text-[11px]"
                      >
                        <Sparkles className="h-3 w-3 text-[#B8A0FF]" /> {label}
                      </Button>
                    ))}
                  </div>

                  <Textarea
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    className="min-h-[360px] font-mono text-xs leading-relaxed"
                  />

                  {activeScript.scene_breakdown && activeScript.scene_breakdown.length > 0 && (
                    <div className="space-y-2 border-t border-[var(--border-color)] pt-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Scene-by-Scene Breakdown (VO, Visuals, B-Roll, On-Screen Text & SFX)
                      </h3>
                      <div className="space-y-2">
                        {activeScript.scene_breakdown.map((sc) => (
                          <div
                            key={sc.scene_number}
                            className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                          >
                            <div className="flex justify-between font-semibold">
                              <span>
                                Scene {sc.scene_number}: {sc.heading}
                              </span>
                              <span className="text-[var(--accent-secondary)]">{sc.duration_seconds}s</span>
                            </div>
                            <p className="mt-1 text-[var(--text-primary)]">{sc.voiceover_text}</p>
                            <div className="mt-1.5 grid gap-1 text-[11px] text-[var(--text-secondary)] sm:grid-cols-2">
                              <span>Visual: {sc.visual_suggestion}</span>
                              <span>B-Roll: {sc.broll_suggestion}</span>
                              <span>Text: {sc.on_screen_text}</span>
                              <span>SFX: {sc.sfx_suggestion}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              ) : (
                <Card>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Select a script or generate a new one to begin editing.
                  </p>
                </Card>
              )}
            </div>
          </div>
        )}

        {tab === "hooks" && (
          <div className="space-y-4">
            <Card>
              <form onSubmit={handleGenerateHooks} className="grid gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <Label>Generate Scored Hooks for Topic</Label>
                  <Input
                    required
                    value={hookTopic}
                    onChange={(e) => setHookTopic(e.target.value)}
                    placeholder="e.g., Why cargo ships avoid the South Atlantic anomaly..."
                  />
                </div>
                <div>
                  <Label>Filter / Target Category</Label>
                  <Select value={hookCategory} onChange={(e) => setHookCategory(e.target.value)}>
                    <option value="all">All Categories</option>
                    <option value="curiosity">Curiosity</option>
                    <option value="shock">Shock</option>
                    <option value="mystery">Mystery</option>
                    <option value="question">Question</option>
                    <option value="emotional">Emotional</option>
                    <option value="controversial">Controversial</option>
                    <option value="story">Story</option>
                    <option value="educational">Educational</option>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" loading={generating} className="w-full">
                    <Sparkles className="h-3.5 w-3.5" /> Generate & Score Hooks
                  </Button>
                </div>
              </form>
              <div className="mt-3">
                <Input
                  value={hookSearch}
                  onChange={(e) => setHookSearch(e.target.value)}
                  placeholder="Search hook library..."
                />
              </div>
            </Card>

            <div className="grid gap-3 md:grid-cols-2">
              {filteredHooks.map((h) => (
                <Card key={h.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="accent">{h.category}</Badge>
                      {h.is_demo && <Badge variant="demo">DEMO</Badge>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => hooks.updateItem(h.id, { is_favorite: !h.is_favorite })}
                        className={h.is_favorite ? "text-amber-300" : "text-[var(--text-secondary)]"}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => hooks.deleteItem(h.id)}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed">{h.hook_text}</p>
                  <div className="grid grid-cols-4 gap-1 text-center text-[10px] text-[var(--text-secondary)]">
                    <div className="rounded bg-[var(--bg-secondary)] p-1">Clarity: {h.score_clarity}</div>
                    <div className="rounded bg-[var(--bg-secondary)] p-1">Relevance: {h.score_relevance}</div>
                    <div className="rounded bg-[var(--bg-secondary)] p-1">Curiosity: {h.score_curiosity}</div>
                    <div className="rounded bg-[var(--bg-secondary)] p-1">Credibility: {h.score_credibility}</div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "structures" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-sm font-semibold">9 Story Structures</h2>
              <div className="space-y-2">
                {STORY_STRUCTURES.map((st) => (
                  <div
                    key={st.id}
                    className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <p className="font-semibold">{st.name}</p>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {st.beats.join(" → ")}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">8 CTA Frameworks</h2>
              <div className="space-y-2">
                {CTA_TEMPLATES.map((cta) => (
                  <div
                    key={cta.type}
                    className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#73D7C1]">{cta.type}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(cta.text);
                          notify("CTA template copied", "success");
                        }}
                        className="text-[11px] text-[var(--accent-primary)] hover:underline"
                      >
                        Copy
                      </button>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">{cta.text}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === "mining" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-2 text-sm font-semibold">Competitor Transcript Structural Mining</h2>
              <p className="mb-3 text-xs text-[var(--text-secondary)]">
                Paste or upload a legally obtained transcript (.txt/.srt). CREATOR OS extracts structural pacing and generates an original outline—never copying competitor lines verbatim.
              </p>
              <form onSubmit={handleMineTranscript} className="space-y-3">
                <div>
                  <Label>Upload Transcript File (Optional)</Label>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs hover:border-[#B8A0FF]/50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Choose .txt or .srt</span>
                    <input
                      type="file"
                      accept=".txt,.srt,.vtt"
                      onChange={handleTranscriptFile}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <Label>Transcript Text</Label>
                  <Textarea
                    required
                    value={transcriptText}
                    onChange={(e) => setTranscriptText(e.target.value)}
                    placeholder="Paste transcript here..."
                    className="min-h-[180px]"
                  />
                </div>
                <div>
                  <Label>Your Original Target Topic</Label>
                  <Input
                    value={mineTopic}
                    onChange={(e) => setMineTopic(e.target.value)}
                    placeholder="e.g., How the Panama Canal Expansion Reshaped Global Trade"
                  />
                </div>
                <Button type="submit" loading={generating}>
                  <Sparkles className="h-3.5 w-3.5" /> Extract Structure & Generate Original Outline
                </Button>
              </form>
            </Card>

            <Card>
              <h2 className="mb-3 text-sm font-semibold">Structural Analysis & Original Outline</h2>
              {mineResult ? (
                <div className="space-y-2.5 text-xs">
                  <div className="rounded bg-[var(--bg-secondary)] p-2.5">
                    <p className="font-semibold text-[#B8A0FF]">Opening Structure</p>
                    <p className="mt-1 text-[var(--text-secondary)]">{String(mineResult.opening_structure || "")}</p>
                  </div>
                  <div className="rounded bg-[var(--bg-secondary)] p-2.5">
                    <p className="font-semibold text-[#73D7C1]">Narrative Progression & Pacing</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {String(mineResult.narrative_progression || "")} {String(mineResult.pacing_notes || "")}
                    </p>
                  </div>
                  <div className="rounded bg-[var(--bg-secondary)] p-2.5">
                    <p className="font-semibold">Original Outline</p>
                    <pre className="mt-1 whitespace-pre-wrap font-sans text-[var(--text-secondary)]">
                      {String(mineResult.original_outline_md || "")}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  Submit a transcript to inspect its pacing beats, retention techniques, and original outline.
                </p>
              )}
            </Card>
          </div>
        )}
      </div>

      <Modal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        title="Script Version History"
        description="Restore any saved revision snapshot into the editor."
      >
        <div className="space-y-2">
          {versions.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
            >
              <div>
                <p className="font-semibold">
                  v{v.version_number} — {v.title}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">{v.change_summary}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditorTitle(v.title);
                  setEditorText(v.content_md);
                  setVersionsOpen(false);
                  notify(`Loaded v${v.version_number}`, "info");
                }}
              >
                Restore
              </Button>
            </div>
          ))}
          {versions.length === 0 && (
            <p className="text-xs text-[var(--text-secondary)]">No snapshots saved yet.</p>
          )}
        </div>
      </Modal>
    </AppShell>
  );
}
