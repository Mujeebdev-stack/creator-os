"use client";

import React, { useEffect, useState } from "react";
import {
  Workflow,
  Copy,
  Star,
  Plus,
  Trash2,
  Play,
  Users,
  ClipboardCheck,
  Bot,
  Search
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import { SPECIALIZED_AGENTS } from "@/lib/ai/agent-catalog";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Tabs,
  Textarea
} from "@/components/ui/primitives";
import type {
  FreelancerRecord,
  PipelineStage,
  PromptRecord,
  SopRecord,
  TaskRecord,
  VideoIdeaRecord,
  WorkflowRecord,
  WorkflowRunRecord
} from "@/lib/types";

const PIPELINE_STAGES: Array<{ id: PipelineStage; label: string }> = [
  { id: "ideas", label: "Ideas" },
  { id: "research", label: "Research" },
  { id: "script", label: "Script" },
  { id: "voiceover", label: "Voiceover" },
  { id: "thumbnail", label: "Thumbnail" },
  { id: "editing", label: "Editing" },
  { id: "review", label: "Review" },
  { id: "ready_to_publish", label: "Ready to Publish" },
  { id: "published", label: "Published" }
];

const PROMPT_CATEGORIES = [
  "research",
  "scripts",
  "hooks",
  "titles",
  "thumbnails",
  "voiceovers",
  "seo",
  "video_production",
  "automation"
];

export default function AutomationPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();

  const ideas = useWorkspaceCollection<VideoIdeaRecord>("video_ideas");
  const prompts = useWorkspaceCollection<PromptRecord>("prompts");
  const sops = useWorkspaceCollection<SopRecord>("sops");
  const freelancers = useWorkspaceCollection<FreelancerRecord>("freelancers");
  const tasks = useWorkspaceCollection<TaskRecord>("tasks");
  const workflows = useWorkspaceCollection<WorkflowRecord>("workflows");
  const runs = useWorkspaceCollection<WorkflowRunRecord>("workflow_runs");

  const [tab, setTab] = useState("pipeline");
  const [draggedIdeaId, setDraggedIdeaId] = useState<string | null>(null);
  const [newIdeaTitle, setNewIdeaTitle] = useState("");

  // Prompt Library
  const [promptSearch, setPromptSearch] = useState("");
  const [promptCat, setPromptCat] = useState("all");
  const [promptForm, setPromptForm] = useState({
    title: "",
    category_slug: "scripts",
    folder: "General",
    tags: "",
    prompt_body: ""
  });

  // SOP
  const [sopTitle, setSopTitle] = useState("");
  const [sopCategory, setSopCategory] = useState("editing");
  const [sopStepsRaw, setSopStepsRaw] = useState("Check audio levels\nVerify B-roll licenses\nReview mobile thumbnail");

  // Freelancer & Task
  const [flForm, setFlForm] = useState({ name: "", role_specialty: "Video Editor", rate_info: "$45/video" });
  const [taskForm, setTaskForm] = useState({ title: "", freelancer_id: "", deadline: "", payment_amount_usd: 45 });

  // Multi-agent run
  const [agentObjective, setAgentObjective] = useState("");
  const [lastRun, setLastRun] = useState<WorkflowRunRecord | null>(null);

  useEffect(() => {
    setProjectContextHint("Automation, Pipeline, Prompts & Agents");
  }, [setProjectContextHint]);

  const handleMoveStage = async (ideaId: string, stage: PipelineStage) => {
    await ideas.updateItem(ideaId, { pipeline_stage: stage });
  };

  const handleDuplicateIdea = async (idea: VideoIdeaRecord) => {
    await ideas.createItem({
      title: `${idea.title} (Copy)`,
      angle: idea.angle,
      target_audience: idea.target_audience,
      video_type: idea.video_type,
      framework: idea.framework,
      pipeline_stage: "ideas",
      priority: idea.priority
    });
  };

  const handleRunAgentChain = async (wf: WorkflowRecord) => {
    if (!agentObjective.trim()) {
      notify("Enter a video topic or objective to run the agent chain", "error");
      return;
    }
    const res = await runAI("agent_workflow", {
      workflow_id: wf.id,
      agent_chain: wf.agent_chain,
      objective: agentObjective
    });
    if (res?.run) {
      setLastRun(res.run);
      runs.reload();
      notify("Multi-agent handoff completed (approval gate flagged where required)", "success");
    }
  };

  const filteredPrompts = prompts.items.filter(
    (p) =>
      (promptCat === "all" || p.category_slug === promptCat) &&
      (p.title.toLowerCase().includes(promptSearch.toLowerCase()) ||
        p.prompt_body.toLowerCase().includes(promptSearch.toLowerCase()))
  );

  return (
    <AppShell
      title="Automation & Operations Center"
      description="9-stage Kanban content pipeline, prompt library, SOP checklists, freelancer board, and multi-agent orchestration."
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "pipeline", label: "13.6 Content Pipeline", count: ideas.items.length },
            { id: "agents", label: "15. Multi-Agent Workflows", count: workflows.items.length },
            { id: "prompts", label: "13.2 Prompt Library", count: prompts.items.length },
            { id: "sops", label: "13.3 SOPs", count: sops.items.length },
            { id: "freelancers", label: "13.4 Freelancers & Tasks", count: tasks.items.length }
          ]}
        />

        {tab === "pipeline" && (
          <div className="space-y-4">
            <Card>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newIdeaTitle.trim()) return;
                  await ideas.createItem({ title: newIdeaTitle, pipeline_stage: "ideas", video_type: "long_form", priority: "medium" });
                  setNewIdeaTitle("");
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  value={newIdeaTitle}
                  onChange={(e) => setNewIdeaTitle(e.target.value)}
                  placeholder="Quick add video project to Ideas stage..."
                />
                <Button type="submit" className="shrink-0">
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </Button>
              </form>
            </Card>

            <div className="flex gap-3 overflow-x-auto pb-3">
              {PIPELINE_STAGES.map((stage) => {
                const cards = ideas.items.filter((i) => i.pipeline_stage === stage.id);
                return (
                  <div
                    key={stage.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedIdeaId) {
                        handleMoveStage(draggedIdeaId, stage.id);
                        setDraggedIdeaId(null);
                      }
                    }}
                    className="w-64 shrink-0 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
                      <span>{stage.label}</span>
                      <Badge variant="neutral">{cards.length}</Badge>
                    </div>
                    <div className="space-y-2">
                      {cards.map((card) => (
                        <div
                          key={card.id}
                          draggable
                          onDragStart={() => setDraggedIdeaId(card.id)}
                          className="cursor-grab rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 text-xs space-y-2"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className="font-medium leading-snug">{card.title}</p>
                            <button
                              type="button"
                              onClick={() => ideas.deleteItem(card.id)}
                              className="text-[var(--text-secondary)] hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <Select
                              value={card.pipeline_stage}
                              onChange={(e) =>
                                handleMoveStage(card.id, e.target.value as PipelineStage)
                              }
                              className="h-7 text-[11px]"
                            >
                              {PIPELINE_STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </Select>
                            <button
                              type="button"
                              onClick={() => handleDuplicateIdea(card)}
                              title="Duplicate project"
                              className="rounded border border-[var(--border-color)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "agents" && (
          <div className="space-y-4">
            <AlertBanner
              tone="info"
              title="Human-in-the-Loop Safety"
              message="Agents validate structured JSON handoffs and pause for user approval before any external publication, spending, or outreach."
            />
            <Card className="space-y-3">
              <Label>Video Objective / Topic for Multi-Agent Chain</Label>
              <Input
                value={agentObjective}
                onChange={(e) => setAgentObjective(e.target.value)}
                placeholder="e.g., Documentary on the 1965 Northeast Blackout for our engineering history channel"
              />
              <div className="grid gap-3 md:grid-cols-2">
                {workflows.items.map((wf) => (
                  <div
                    key={wf.id}
                    className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{wf.name}</span>
                      <Button size="sm" loading={generating} onClick={() => handleRunAgentChain(wf)}>
                        <Play className="h-3.5 w-3.5" /> Run Chain
                      </Button>
                    </div>
                    <p className="text-[var(--text-secondary)]">{wf.description}</p>
                    <p className="font-mono text-[11px] text-[#B8A0FF]">
                      {wf.agent_chain.join(" → ")}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {lastRun && (
              <Card className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Latest Agent Handoff Output</h3>
                  <Badge variant={lastRun.status === "awaiting_approval" ? "warn" : "mint"}>
                    {lastRun.status}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {lastRun.step_outputs.map((step, i) => (
                    <div key={i} className="rounded bg-[var(--bg-secondary)] p-2.5 text-xs">
                      <p className="font-semibold text-[#73D7C1]">
                        {i + 1}. {step.agent.toUpperCase()} ({step.provider}/{step.model})
                      </p>
                      <pre className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap text-[11px] text-[var(--text-secondary)]">
                        {JSON.stringify(step.output, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              {SPECIALIZED_AGENTS.map((ag) => (
                <Card key={ag.id} className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#B8A0FF]">
                    <Bot className="h-4 w-4" /> {ag.name}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">{ag.purpose}</p>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "prompts" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 text-sm font-semibold">Create Reusable Prompt</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const vars = Array.from(promptForm.prompt_body.matchAll(/\{\{(\w+)\}\}/g)).map(
                    (m) => m[1]
                  );
                  await prompts.createItem({
                    title: promptForm.title,
                    category_slug: promptForm.category_slug,
                    folder: promptForm.folder,
                    tags: promptForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
                    variables: vars,
                    prompt_body: promptForm.prompt_body,
                    version: 1,
                    is_favorite: false
                  });
                  setPromptForm((p) => ({ ...p, title: "", prompt_body: "", tags: "" }));
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <Label>Prompt Title</Label>
                  <Input
                    required
                    value={promptForm.title}
                    onChange={(e) => setPromptForm({ ...promptForm, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Category</Label>
                    <Select
                      value={promptForm.category_slug}
                      onChange={(e) => setPromptForm({ ...promptForm, category_slug: e.target.value })}
                    >
                      {PROMPT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>Folder</Label>
                    <Input
                      value={promptForm.folder}
                      onChange={(e) => setPromptForm({ ...promptForm, folder: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Prompt Body (supports {"{{variable}}"} syntax)</Label>
                  <Textarea
                    required
                    value={promptForm.prompt_body}
                    onChange={(e) => setPromptForm({ ...promptForm, prompt_body: e.target.value })}
                    placeholder="Write 5 hooks about {{topic}} for {{audience}}..."
                  />
                </div>
                <Button type="submit" className="w-full">
                  Save Prompt
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-8">
              <Card className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  <Input
                    value={promptSearch}
                    onChange={(e) => setPromptSearch(e.target.value)}
                    placeholder="Search prompts..."
                    className="pl-8"
                  />
                </div>
                <Select value={promptCat} onChange={(e) => setPromptCat(e.target.value)} className="w-44">
                  <option value="all">All Categories</option>
                  {PROMPT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Card>

              <div className="grid gap-3 sm:grid-cols-2">
                {filteredPrompts.map((p) => (
                  <Card key={p.id} className="space-y-2 text-xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{p.title}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">
                          {p.category_slug} • {p.folder} • v{p.version}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => prompts.updateItem(p.id, { is_favorite: !p.is_favorite })}
                          className={p.is_favorite ? "text-amber-300" : "text-[var(--text-secondary)]"}
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            prompts.createItem({
                              ...p,
                              title: `${p.title} (Copy)`,
                              version: p.version + 1
                            })
                          }
                          title="Duplicate"
                          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => prompts.deleteItem(p.id)}
                          className="text-[var(--text-secondary)] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="rounded bg-[var(--bg-secondary)] p-2 font-mono text-[11px] text-[var(--text-secondary)]">
                      {p.prompt_body}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "sops" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <ClipboardCheck className="h-4 w-4 text-[#73D7C1]" /> Create SOP Checklist
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const steps = sopStepsRaw
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((title, idx) => ({ id: `step-${idx + 1}`, title, details: "", required: true }));
                  await sops.createItem({ title: sopTitle, category: sopCategory, description: "", steps });
                  setSopTitle("");
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <Label>SOP Title</Label>
                  <Input required value={sopTitle} onChange={(e) => setSopTitle(e.target.value)} />
                </div>
                <div>
                  <Label>Department</Label>
                  <Select value={sopCategory} onChange={(e) => setSopCategory(e.target.value)}>
                    <option value="research">Research</option>
                    <option value="scriptwriting">Scriptwriting</option>
                    <option value="thumbnail">Thumbnail Design</option>
                    <option value="editing">Video Editing</option>
                    <option value="quality_control">Quality Control</option>
                    <option value="publishing">Uploading & Publishing</option>
                  </Select>
                </div>
                <div>
                  <Label>Checklist Steps (one per line)</Label>
                  <Textarea value={sopStepsRaw} onChange={(e) => setSopStepsRaw(e.target.value)} />
                </div>
                <Button type="submit" className="w-full">
                  Save SOP
                </Button>
              </form>
            </Card>
            <div className="space-y-3 lg:col-span-8">
              {sops.items.map((sop) => (
                <Card key={sop.id} className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <Badge variant="accent">{sop.category}</Badge>
                      <h3 className="mt-1 text-sm font-semibold">{sop.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => sops.deleteItem(sop.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ul className="space-y-1 text-[var(--text-secondary)]">
                    {sop.steps.map((st, idx) => (
                      <li key={st.id}>
                        {idx + 1}. {st.title}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "freelancers" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Users className="h-4 w-4 text-[#B8A0FF]" /> Freelancer Roster
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await freelancers.createItem({
                    ...flForm,
                    email: "",
                    skills: [flForm.role_specialty],
                    performance_rating: 5,
                    status: "active"
                  });
                  setFlForm((p) => ({ ...p, name: "" }));
                }}
                className="grid grid-cols-3 gap-2 text-xs"
              >
                <Input
                  required
                  placeholder="Name"
                  value={flForm.name}
                  onChange={(e) => setFlForm({ ...flForm, name: e.target.value })}
                />
                <Input
                  placeholder="Specialty"
                  value={flForm.role_specialty}
                  onChange={(e) => setFlForm({ ...flForm, role_specialty: e.target.value })}
                />
                <Button type="submit">Add</Button>
              </form>
              <div className="space-y-2">
                {freelancers.items.map((fl) => (
                  <div
                    key={fl.id}
                    className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{fl.name}</p>
                      <p className="text-[var(--text-secondary)]">
                        {fl.role_specialty} • {fl.rate_info}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => freelancers.deleteItem(fl.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Workflow className="h-4 w-4 text-[#73D7C1]" /> Assigned Production Tasks
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await tasks.createItem({
                    title: taskForm.title,
                    freelancer_id: taskForm.freelancer_id || null,
                    deadline: taskForm.deadline || null,
                    payment_amount_usd: taskForm.payment_amount_usd,
                    status: "todo",
                    task_type: "editing"
                  });
                  setTaskForm((p) => ({ ...p, title: "" }));
                }}
                className="grid grid-cols-3 gap-2 text-xs"
              >
                <Input
                  required
                  placeholder="Deliverable title"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
                <Select
                  value={taskForm.freelancer_id}
                  onChange={(e) => setTaskForm({ ...taskForm, freelancer_id: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {freelancers.items.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit">Assign</Button>
              </form>
              <div className="space-y-2">
                {tasks.items.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-[var(--text-secondary)]">${t.payment_amount_usd}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={t.status}
                        onChange={(e) =>
                          tasks.updateItem(t.id, { status: e.target.value as TaskRecord["status"] })
                        }
                        className="h-7 w-28 text-[11px]"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="revision">Revision</option>
                        <option value="done">Done</option>
                      </Select>
                      <button
                        type="button"
                        onClick={() => tasks.deleteItem(t.id)}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
