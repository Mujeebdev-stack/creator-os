"use client";

import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Sparkles, Download, Upload, Eye, Trash2, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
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
import type { ScriptRecord, ThumbnailRecord } from "@/lib/types";

const THUMBNAIL_STYLES = [
  "Photorealistic",
  "Documentary",
  "Stick-figure",
  "Cinematic",
  "Minimalist",
  "Historical",
  "Educational",
  "Mystery",
  "News-style"
];

const TEXT_FORMULAS = [
  { label: "Short Curiosity", example: "IT CHANGED EVERYTHING" },
  { label: "Mystery Statement", example: "NOBODY KNEW WHY" },
  { label: "Unexpected Claim", example: "THE $0 BILLION MISTAKE" },
  { label: "Number Hook", example: "26 DAYS TO FAILURE" },
  { label: "Question Hook", example: "WHY DID IT SINK?" },
  { label: "Emotional Hook", example: "LEFT BEHIND FOREVER" }
];

export default function ThumbnailsPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();
  const thumbnails = useWorkspaceCollection<ThumbnailRecord>("thumbnails");
  const scripts = useWorkspaceCollection<ScriptRecord>("scripts");

  const [tab, setTab] = useState("studio");
  const [form, setForm] = useState({
    video_title: "",
    script_id: "",
    concept_summary: "",
    style: "Documentary",
    aspect_ratio: "16:9",
    overlay_text: "26 DAYS LEFT",
    image_prompt: "",
    ab_variant_label: "A"
  });
  const [uploadedBgUrl, setUploadedBgUrl] = useState<string | null>(null);
  const [ctrReview, setCtrReview] = useState<ThumbnailRecord["ctr_review"] | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setProjectContextHint("Thumbnail Studio");
  }, [setProjectContextHint]);

  // Render live 1280x720 preview canvas with text overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawOverlay = () => {
      // Dark vignette gradient for contrast
      const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
      grad.addColorStop(0, "rgba(11, 13, 18, 0.2)");
      grad.addColorStop(1, "rgba(11, 13, 18, 0.85)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Bold mobile-legible text overlay
      const words = (form.overlay_text || "").trim().toUpperCase();
      if (words) {
        ctx.font = "800 84px Inter, system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillStyle = "#0B0D12";
        ctx.fillText(words, canvas.width - 52, canvas.height / 2 + 28);
        ctx.fillStyle = "#F5F7FA";
        ctx.fillText(words, canvas.width - 56, canvas.height / 2 + 24);
      }
      ctx.font = "600 22px Inter, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#B8A0FF";
      ctx.fillText(`STYLE: ${form.style.toUpperCase()} • VARIANT ${form.ab_variant_label}`, 48, 56);
    };

    ctx.fillStyle = "#11151D";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (uploadedBgUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        drawOverlay();
      };
      img.src = uploadedBgUrl;
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      bgGrad.addColorStop(0, "#171C26");
      bgGrad.addColorStop(1, "#0B0D12");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawOverlay();
    }
  }, [uploadedBgUrl, form.overlay_text, form.style, form.ab_variant_label]);

  const handleGenerateConcepts = async (e: React.FormEvent) => {
    e.preventDefault();
    const linkedScript = scripts.items.find((s) => s.id === form.script_id);
    const res = await runAI("thumbnail_concept", {
      video_title: form.video_title,
      concept: form.concept_summary,
      style: form.style,
      script_excerpt: linkedScript?.content_md.slice(0, 1000) || ""
    });
    const list = (res?.structured as { concepts?: Array<Record<string, string>> } | null)?.concepts;
    if (Array.isArray(list) && list.length > 0) {
      for (const c of list) {
        await thumbnails.createItem({
          video_title: form.video_title,
          script_id: form.script_id || null,
          concept_summary: c.concept_summary || form.concept_summary,
          style: form.style,
          aspect_ratio: form.aspect_ratio,
          overlay_text: c.overlay_text || form.overlay_text,
          image_prompt: c.image_prompt || "",
          image_url: null,
          generation_status: "prompt_only",
          ab_variant_label: c.ab_variant_label || "A",
          ctr_review: {}
        });
      }
      setForm((prev) => ({
        ...prev,
        overlay_text: list[0].overlay_text || prev.overlay_text,
        image_prompt: list[0].image_prompt || prev.image_prompt
      }));
    }
  };

  const handleGenerateActualImage = async () => {
    if (!form.image_prompt.trim()) {
      notify("Enter or generate an image prompt first", "error");
      return;
    }
    const res = await runAI("thumbnail_image", { image_prompt: form.image_prompt });
    if (res?.imageUrl) {
      setUploadedBgUrl(res.imageUrl);
      await thumbnails.createItem({
        video_title: form.video_title || "Generated Thumbnail",
        concept_summary: form.concept_summary,
        style: form.style,
        aspect_ratio: "16:9",
        overlay_text: form.overlay_text,
        image_prompt: form.image_prompt,
        image_url: res.imageUrl,
        generation_status: "generated",
        ab_variant_label: form.ab_variant_label,
        ctr_review: ctrReview || {}
      });
    }
  };

  const handleRunCtrReview = async () => {
    const res = await runAI("thumbnail_ctr_review", {
      video_title: form.video_title,
      overlay_text: form.overlay_text,
      concept_summary: form.concept_summary,
      image_prompt: form.image_prompt,
      style: form.style
    });
    if (res?.structured) {
      setCtrReview(res.structured as ThumbnailRecord["ctr_review"]);
    }
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5_000_000) {
      notify("Please choose an image under 5MB", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setUploadedBgUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const export1280x720 = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(form.video_title || "thumbnail").replace(/[^a-z0-9-_]+/gi, "_")}_1280x720.png`;
    a.click();
    notify("Exported 1280x720 PNG thumbnail", "success");
  };

  return (
    <AppShell
      title="Thumbnail Studio"
      description="Psychology-backed concepts, 9 style prompts, A/B variations, external image provider generation, and 1280×720 PNG export."
    >
      <div className="space-y-5">
        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "studio", label: "8.4 Generator & Canvas", count: thumbnails.items.length },
            { id: "formulas", label: "8.1 Psychology & 8.2 Text Formulas" },
            { id: "ab", label: "8.6 A/B Variations & Experiment CTR" }
          ]}
        />

        {tab === "studio" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="space-y-3 lg:col-span-5">
              <form onSubmit={handleGenerateConcepts} className="space-y-3 text-xs">
                <div>
                  <Label>Video Title</Label>
                  <Input
                    required
                    value={form.video_title}
                    onChange={(e) => setForm({ ...form, video_title: e.target.value })}
                    placeholder="Why the First Transatlantic Cable Died in 26 Days"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Style Preset</Label>
                    <Select
                      value={form.style}
                      onChange={(e) => setForm({ ...form, style: e.target.value })}
                    >
                      {THUMBNAIL_STYLES.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>Link Script (Optional)</Label>
                    <Select
                      value={form.script_id}
                      onChange={(e) => setForm({ ...form, script_id: e.target.value })}
                    >
                      <option value="">None</option>
                      {scripts.items.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Main Visual Concept</Label>
                  <Textarea
                    value={form.concept_summary}
                    onChange={(e) => setForm({ ...form, concept_summary: e.target.value })}
                    placeholder="Cross-section of glowing copper ocean cable snapping in abyssal dark water..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Text Overlay (2-4 words)</Label>
                    <Input
                      value={form.overlay_text}
                      onChange={(e) => setForm({ ...form, overlay_text: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Variant Label</Label>
                    <Input
                      value={form.ab_variant_label}
                      onChange={(e) => setForm({ ...form, ab_variant_label: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Image Generation Prompt</Label>
                  <Textarea
                    value={form.image_prompt}
                    onChange={(e) => setForm({ ...form, image_prompt: e.target.value })}
                    placeholder="Prompt appears here after concept generation or type your own..."
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={generating}>
                    <Sparkles className="h-3.5 w-3.5" /> Generate 3 A/B Prompts
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={generating}
                    onClick={handleGenerateActualImage}
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> Render Image via Provider
                  </Button>
                  <Button type="button" variant="outline" loading={generating} onClick={handleRunCtrReview}>
                    <Eye className="h-3.5 w-3.5" /> CTR Critique
                  </Button>
                </div>
              </form>
            </Card>

            <div className="space-y-4 lg:col-span-7">
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">1280 × 720 Composite Preview</h2>
                  <div className="flex gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs hover:border-[#B8A0FF]/50">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Base Image</span>
                      <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
                    </label>
                    <Button size="sm" onClick={export1280x720}>
                      <Download className="h-3.5 w-3.5" /> Export 1280×720 PNG
                    </Button>
                  </div>
                </div>
                <canvas
                  ref={canvasRef}
                  width={1280}
                  height={720}
                  className="w-full rounded-md border border-[var(--border-color)] bg-[#0B0D12]"
                />
                <AlertBanner
                  tone="info"
                  message="Prompts are never misrepresented as rendered images. Actual AI raster images require an enabled Image provider (OpenAI Image or FLUX) in AI Studio, or upload your own visual above."
                />
              </Card>

              {ctrReview && (
                <Card className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">8.5 CTR Optimization Critique</h3>
                    <Badge variant="warn">Heuristic Review (Not a CTR Guarantee)</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs sm:grid-cols-6">
                    {[
                      ["Readability", ctrReview.readability],
                      ["Clarity", ctrReview.subject_clarity],
                      ["Contrast", ctrReview.contrast],
                      ["Curiosity", ctrReview.curiosity],
                      ["Title Fit", ctrReview.title_alignment],
                      ["Mobile", ctrReview.mobile_suitability]
                    ].map(([k, v]) => (
                      <div key={String(k)} className="rounded bg-[var(--bg-secondary)] p-2 text-center">
                        <p className="text-[10px] text-[var(--text-secondary)]">{k}</p>
                        <p className="font-mono font-semibold">{v ?? "—"}/10</p>
                      </div>
                    ))}
                  </div>
                  {ctrReview.suggestions && (
                    <ul className="list-disc pl-4 text-xs text-[var(--text-secondary)] space-y-1">
                      {ctrReview.suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  )}
                </Card>
              )}
            </div>
          </div>
        )}

        {tab === "formulas" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-2">
              <h2 className="text-sm font-semibold">8.1 Thumbnail Psychology Checklist</h2>
              {[
                "Visual Hierarchy: 1 focal subject + 1 supporting element max",
                "Subject Placement: Rule of thirds; leave opposing side clean for mobile text",
                "Contrast: Separate foreground silhouette from dark or muted background",
                "Curiosity: Show the mid-action moment before resolution",
                "Text Readability: 2-4 high-contrast words readable at 160px mobile width",
                "Title-Thumbnail Alignment: Complement the title rather than repeating it verbatim"
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded bg-[var(--bg-secondary)] p-2.5 text-xs">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#73D7C1]" />
                  <span>{item}</span>
                </div>
              ))}
            </Card>
            <Card className="space-y-2">
              <h2 className="text-sm font-semibold">8.2 High-Impact Text Formulas</h2>
              {TEXT_FORMULAS.map((tf) => (
                <div
                  key={tf.label}
                  className="flex items-center justify-between rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold">{tf.label}</p>
                    <p className="font-mono text-[#B8A0FF]">{tf.example}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setForm((p) => ({ ...p, overlay_text: tf.example }));
                      setTab("studio");
                    }}
                  >
                    Use
                  </Button>
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === "ab" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {thumbnails.items.map((th) => (
              <Card key={th.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="accent">Variant {th.ab_variant_label}</Badge>
                    <Badge variant={th.generation_status === "generated" ? "mint" : "neutral"}>
                      {th.generation_status === "generated" ? "Rendered Image" : "Prompt Concept"}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => thumbnails.deleteItem(th.id)}
                    className="text-[var(--text-secondary)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {th.image_url && (
                  <img
                    src={th.image_url}
                    alt={th.video_title}
                    className="aspect-video w-full rounded object-cover border border-[var(--border-color)]"
                  />
                )}
                <h3 className="text-xs font-semibold">{th.video_title}</h3>
                <p className="text-[11px] text-[var(--text-secondary)]">{th.concept_summary}</p>
                <p className="rounded bg-[var(--bg-secondary)] p-2 font-mono text-[10px] text-[var(--text-secondary)]">
                  {th.image_prompt}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="Real YT CTR %"
                    defaultValue={th.experiment_ctr_pct ?? ""}
                    onBlur={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      thumbnails.updateItem(th.id, { experiment_ctr_pct: val });
                    }}
                    className="h-7 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setForm((p) => ({
                        ...p,
                        video_title: th.video_title,
                        overlay_text: th.overlay_text,
                        image_prompt: th.image_prompt
                      }));
                      if (th.image_url) setUploadedBgUrl(th.image_url);
                      setTab("studio");
                    }}
                  >
                    Load
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
