"use client";

import React, { useEffect, useState } from "react";
import { Clapperboard, Sparkles, Plus, Trash2, Layers } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import { EDITING_TEMPLATES } from "@/lib/constants/studio";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Select,
  Tabs
} from "@/components/ui/primitives";
import type { ProductionProjectRecord, SceneRecord, ScriptRecord } from "@/lib/types";

const MOTION_GRAPHICS_LIBRARY = [
  "Animated Kinetic Text Callouts",
  "Geo-Route & Historical Territory Maps",
  "Chronological Timeline Scrubbers",
  "Annotated Data Charts & Growth Curves",
  "Evidence Pin & Document Highlight Effects",
  "Live Numeric Counters",
  "L-Cut / J-Cut Audio-Led Scene Transitions"
];

export default function ProductionPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();

  const projects = useWorkspaceCollection<ProductionProjectRecord>("production_projects");
  const scenes = useWorkspaceCollection<SceneRecord>("scenes");
  const scripts = useWorkspaceCollection<ScriptRecord>("scripts");

  const [tab, setTab] = useState("planner");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [newProjName, setNewProjName] = useState("");
  const [newProjTemplate, setNewProjTemplate] = useState("Documentary");
  const [linkedScriptId, setLinkedScriptId] = useState("");

  useEffect(() => {
    setProjectContextHint("Video Production Studio");
  }, [setProjectContextHint]);

  const activeProject =
    projects.items.find((p) => p.id === selectedProjectId) || projects.items[0] || null;
  const projectScenes = scenes.items
    .filter((s) => activeProject && s.production_project_id === activeProject.id)
    .sort((a, b) => a.scene_order - b.scene_order);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const created = await projects.createItem({
      name: newProjName,
      editing_template: newProjTemplate,
      script_id: linkedScriptId || null,
      pipeline_stage: "editing"
    });
    if (created) {
      setSelectedProjectId(created.id);
      setNewProjName("");
    }
  };

  const handleGenerateScenesFromScript = async () => {
    if (!activeProject) return;
    const script = scripts.items.find((s) => s.id === (activeProject.script_id || linkedScriptId));
    if (!script) {
      notify("Select or link a saved script first", "error");
      return;
    }
    const res = await runAI("production_plan", {
      editing_template: activeProject.editing_template,
      script_title: script.title,
      script_text: script.content_md
    });
    const list = (res?.structured as { scenes?: Array<Partial<SceneRecord>> } | null)?.scenes;
    if (Array.isArray(list)) {
      for (const sc of list) {
        await scenes.createItem({
          production_project_id: activeProject.id,
          scene_order: sc.scene_order ?? 1,
          narration_text: sc.narration_text || "",
          broll_type: sc.broll_type || "Archival / Stock",
          main_visual: sc.main_visual || "",
          camera_movement: sc.camera_movement || "Slow push-in",
          duration_seconds: sc.duration_seconds || 8,
          transition_type: sc.transition_type || "Cross dissolve",
          motion_graphic: sc.motion_graphic || "",
          sfx_cue: sc.sfx_cue || "",
          supporting_text: sc.supporting_text || "",
          production_notes: sc.production_notes || ""
        });
      }
    }
  };

  const handleAddBlankScene = async () => {
    if (!activeProject) return;
    await scenes.createItem({
      production_project_id: activeProject.id,
      scene_order: projectScenes.length + 1,
      narration_text: "Enter voiceover line...",
      broll_type: "Stock Footage",
      main_visual: "Establishing shot",
      camera_movement: "Slow pan",
      duration_seconds: 8,
      transition_type: "Cut",
      motion_graphic: "Lower third",
      sfx_cue: "Subtle whoosh"
    });
  };

  return (
    <AppShell
      title="Video Production Studio"
      description="Scene-by-scene B-roll planning, motion graphics, editing templates, and licensed media workflows."
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "planner", label: "9.1 Scene Planner", count: projectScenes.length },
            { id: "templates", label: "9.3 Motion Graphics & 9.5 Editing Templates" }
          ]}
        />

        {tab === "planner" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <Card>
                <h2 className="mb-3 text-sm font-semibold">Create Production Timeline</h2>
                <form onSubmit={handleCreateProject} className="space-y-2.5 text-xs">
                  <div>
                    <Label>Project Name</Label>
                    <Input
                      required
                      value={newProjName}
                      onChange={(e) => setNewProjName(e.target.value)}
                      placeholder="Transatlantic Cable — Edit v1"
                    />
                  </div>
                  <div>
                    <Label>Editing Template</Label>
                    <Select
                      value={newProjTemplate}
                      onChange={(e) => setNewProjTemplate(e.target.value)}
                    >
                      {EDITING_TEMPLATES.map((t) => (
                        <option key={t.id}>{t.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>Source Script</Label>
                    <Select
                      value={linkedScriptId}
                      onChange={(e) => setLinkedScriptId(e.target.value)}
                    >
                      <option value="">Optional script link</option>
                      {scripts.items.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button type="submit" className="w-full">
                    <Plus className="h-3.5 w-3.5" /> Create Production Project
                  </Button>
                </form>
              </Card>

              <Card>
                <h2 className="mb-2 text-sm font-semibold">Production Projects</h2>
                <div className="space-y-1.5">
                  {projects.items.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`flex cursor-pointer items-center justify-between rounded border p-2 text-xs ${
                        activeProject?.id === p.id
                          ? "border-[#B8A0FF]/50 bg-[#B8A0FF]/10"
                          : "border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">{p.editing_template}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          projects.deleteItem(p.id);
                        }}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="space-y-3 lg:col-span-8">
              {activeProject ? (
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
                    <div>
                      <h2 className="text-sm font-semibold">{activeProject.name}</h2>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Template: {activeProject.editing_template} • {projectScenes.length} scenes
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={handleAddBlankScene}>
                        <Plus className="h-3.5 w-3.5" /> Add Scene
                      </Button>
                      <Button size="sm" loading={generating} onClick={handleGenerateScenesFromScript}>
                        <Sparkles className="h-3.5 w-3.5" /> AI Scene Breakdown
                      </Button>
                    </div>
                  </div>

                  {projectScenes.length === 0 ? (
                    <EmptyState
                      icon={Clapperboard}
                      title="No Scenes Yet"
                      description="Add scenes manually or generate a complete B-roll, camera movement, and SFX plan from your linked script."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {projectScenes.map((sc) => (
                        <div
                          key={sc.id}
                          className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#B8A0FF]">
                              Scene #{sc.scene_order} • {sc.duration_seconds}s • {sc.transition_type}
                            </span>
                            <button
                              type="button"
                              onClick={() => scenes.deleteItem(sc.id)}
                              className="text-[var(--text-secondary)] hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-[var(--text-primary)]">{sc.narration_text}</p>
                          <div className="grid gap-1.5 text-[11px] text-[var(--text-secondary)] sm:grid-cols-2">
                            <span>B-Roll: {sc.broll_type}</span>
                            <span>Visual: {sc.main_visual}</span>
                            <span>Camera: {sc.camera_movement}</span>
                            <span>Motion Graphic: {sc.motion_graphic}</span>
                            <span>SFX: {sc.sfx_cue}</span>
                            <span>On-Screen Text: {sc.supporting_text || "—"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ) : (
                <EmptyState
                  icon={Clapperboard}
                  title="Select or Create a Production Project"
                  description="Organize scene sequencing, B-roll rules, and editing templates for each video."
                />
              )}
            </div>
          </div>
        )}

        {tab === "templates" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-2">
              <h2 className="text-sm font-semibold">9.5 Reusable Editing Templates</h2>
              {EDITING_TEMPLATES.map((t) => (
                <div key={t.id} className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#B8A0FF]">{t.name}</span>
                    <Badge variant="neutral">{t.pacing}</Badge>
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)]">Transitions: {t.transitions}</p>
                  <p className="text-[var(--text-secondary)]">Graphics: {t.graphics}</p>
                </div>
              ))}
            </Card>
            <Card className="space-y-2">
              <h2 className="text-sm font-semibold">9.3 Motion Graphics Library</h2>
              {MOTION_GRAPHICS_LIBRARY.map((mg) => (
                <div key={mg} className="flex items-center gap-2 rounded bg-[var(--bg-secondary)] p-2.5 text-xs">
                  <Layers className="h-4 w-4 text-[#73D7C1]" />
                  <span>{mg}</span>
                </div>
              ))}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
