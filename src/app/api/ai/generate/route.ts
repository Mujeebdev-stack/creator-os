import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, requireWorkspaceAccess } from "@/lib/auth/session";
import {
  generateImageWithConfiguredProvider,
  generateVoiceoverWithConfiguredProvider,
  runTextGateway
} from "@/lib/ai/gateway";
import { extractJsonFromModelText, invokeSpecializedAgent, type AgentRoleId } from "@/lib/ai/agents";
import { sanitizeUntrustedPromptData } from "@/lib/crypto";
import { insertRecord, mutateDb } from "@/lib/db";
import type { AITaskType, ModelSelectionMode } from "@/lib/types";

const GenerateSchema = z.object({
  mode: z.enum([
    "niche_report",
    "competitor_analysis",
    "channel_strategy",
    "video_ideas",
    "script_full",
    "script_action",
    "script_mine",
    "hooks_generate",
    "thumbnail_concept",
    "thumbnail_image",
    "thumbnail_ctr_review",
    "production_plan",
    "voiceover_audio",
    "seo_pack",
    "assistant_chat",
    "agent_workflow"
  ]),
  selectionMode: z.enum(["auto", "cheapest", "fastest", "best_quality", "custom"]).optional(),
  preferredProvider: z.string().optional(),
  preferredModel: z.string().optional(),
  confirmedSpend: z.boolean().optional(),
  allowFallbackWithConsent: z.boolean().optional(),
  channelId: z.string().nullable().optional(),
  payload: z.record(z.unknown())
});

const MODE_TASK_MAP: Record<string, AITaskType> = {
  niche_report: "complex_strategy",
  competitor_analysis: "competitor_analysis",
  channel_strategy: "complex_strategy",
  video_ideas: "video_ideas",
  script_full: "long_scripts",
  script_action: "script_review",
  script_mine: "competitor_analysis",
  hooks_generate: "simple_titles",
  thumbnail_concept: "thumbnail_prompts",
  thumbnail_ctr_review: "thumbnail_prompts",
  production_plan: "video_ideas",
  seo_pack: "seo_metadata",
  assistant_chat: "general_assistant"
};

export async function POST(req: Request) {
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  if (!checkRateLimit(`ai:${access.workspace.id}`, 40, 60_000)) {
    return NextResponse.json({ error: "AI rate limit reached. Please pause briefly." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = GenerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid AI generation request" }, { status: 400 });
  }

  const {
    mode,
    selectionMode,
    preferredProvider,
    preferredModel,
    confirmedSpend,
    allowFallbackWithConsent,
    channelId,
    payload
  } = parsed.data;

  // --- Image Generation ---
  if (mode === "thumbnail_image") {
    const prompt = String(payload.image_prompt || payload.concept || "");
    if (!prompt.trim()) {
      return NextResponse.json({ error: "Image prompt is required" }, { status: 400 });
    }
    const imgRes = await generateImageWithConfiguredProvider({
      workspaceId: access.workspace.id,
      userId: access.ctx.user.id,
      prompt,
      preferredProvider
    });
    if (!imgRes.ok) {
      return NextResponse.json({ ok: false, errorCode: "NO_IMAGE_PROVIDER", errorMessage: imgRes.errorMessage }, { status: 422 });
    }
    return NextResponse.json(imgRes);
  }

  // --- Voiceover Audio TTS ---
  if (mode === "voiceover_audio") {
    const text = String(payload.input_text || "");
    const provider = String(payload.provider || "openai_tts");
    const voiceId = String(payload.voice_id || "onyx");
    const format = payload.audio_format === "wav" ? "wav" : "mp3";
    const speed = typeof payload.speed === "number" ? payload.speed : 1;
    if (!text.trim()) {
      return NextResponse.json({ error: "Narration text is required" }, { status: 400 });
    }
    const ttsRes = await generateVoiceoverWithConfiguredProvider({
      workspaceId: access.workspace.id,
      userId: access.ctx.user.id,
      provider,
      voiceId,
      text,
      format,
      speed
    });
    if (!ttsRes.ok) {
      return NextResponse.json({ ok: false, errorCode: "NO_VOICE_PROVIDER", errorMessage: ttsRes.errorMessage }, { status: 422 });
    }
    return NextResponse.json(ttsRes);
  }

  // --- Multi-Agent Workflow Execution ---
  if (mode === "agent_workflow") {
    const chain = Array.isArray(payload.agent_chain)
      ? (payload.agent_chain as AgentRoleId[])
      : (["research", "strategy", "script", "thumbnail", "production", "seo"] as AgentRoleId[]);
    const objective = String(payload.objective || "Build an original faceless YouTube video package");
    const workflowId = typeof payload.workflow_id === "string" ? payload.workflow_id : null;

    const runId = crypto.randomUUID();
    const stepOutputs: Array<{
      agent: string;
      status: string;
      output: unknown;
      provider?: string;
      model?: string;
      requires_approval?: boolean;
    }> = [];

    let prior: unknown = null;
    let awaitingApproval = false;

    for (const agentId of chain) {
      const res = await invokeSpecializedAgent({
        agentId,
        workspaceId: access.workspace.id,
        userId: access.ctx.user.id,
        channelId,
        objective,
        priorHandoff: prior,
        selectionMode: selectionMode as ModelSelectionMode | undefined,
        preferredProvider,
        preferredModel,
        confirmedSpend
      });
      if (!res.ok) {
        await insertRecord("workflow_runs", {
          id: runId,
          workspace_id: access.workspace.id,
          workflow_id: workflowId,
          status: "failed",
          input_payload: payload,
          step_outputs: stepOutputs,
          error_message: res.errorMessage || "Workflow halted at agent step",
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString()
        });
        return NextResponse.json(
          { ok: false, errorCode: res.errorCode, errorMessage: res.errorMessage, stepOutputs },
          { status: 422 }
        );
      }
      stepOutputs.push({
        agent: agentId,
        status: res.result.requires_user_approval ? "awaiting_approval" : "completed",
        output: res.result,
        provider: res.provider,
        model: res.model,
        requires_approval: res.result.requires_user_approval
      });
      if (res.result.requires_user_approval) {
        awaitingApproval = true;
      }
      prior = res.result;
    }

    const runRecord = await insertRecord("workflow_runs", {
      id: runId,
      workspace_id: access.workspace.id,
      workflow_id: workflowId,
      status: awaitingApproval ? "awaiting_approval" : "completed",
      input_payload: payload,
      step_outputs: stepOutputs,
      error_message: null,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    });

    await mutateDb((db) => {
      db.notifications.unshift({
        id: crypto.randomUUID(),
        workspace_id: access.workspace.id,
        user_id: access.ctx.user.id,
        title: awaitingApproval ? "Agent Workflow Awaiting Approval" : "Agent Workflow Completed",
        body: `Completed ${stepOutputs.length} agent handoff steps for "${objective.slice(0, 60)}".`,
        category: "automation",
        is_read: false,
        created_at: new Date().toISOString()
      });
    });

    return NextResponse.json({ ok: true, run: runRecord });
  }

  // --- Text / Structured AI Tasks ---
  const prompts = buildTaskPrompts(mode, payload);
  const gatewayRes = await runTextGateway({
    workspaceId: access.workspace.id,
    userId: access.ctx.user.id,
    channelId,
    taskType: MODE_TASK_MAP[mode] || "general_assistant",
    selectionMode: selectionMode as ModelSelectionMode | undefined,
    preferredProvider,
    preferredModel,
    systemPrompt: prompts.system,
    userPrompt: prompts.user,
    confirmedSpend,
    allowFallbackWithConsent,
    maxTokens: mode === "script_full" ? 3600 : 2200
  });

  if (!gatewayRes.ok) {
    const status =
      gatewayRes.errorCode === "CONFIRMATION_REQUIRED" ||
      gatewayRes.errorCode === "FALLBACK_CONSENT_REQUIRED"
        ? 409
        : 422;
    return NextResponse.json(
      {
        ok: false,
        errorCode: gatewayRes.errorCode,
        errorMessage: gatewayRes.errorMessage,
        estimatedCostUsd: gatewayRes.estimatedCostUsd,
        fallbackCandidate: gatewayRes.fallbackCandidate,
        attempts: gatewayRes.attempts
      },
      { status }
    );
  }

  const structured = prompts.expectJson ? extractJsonFromModelText(gatewayRes.text) : null;

  return NextResponse.json({
    ok: true,
    text: gatewayRes.text,
    structured,
    provider: gatewayRes.provider,
    model: gatewayRes.model,
    fallbackUsed: gatewayRes.fallbackUsed,
    inputTokens: gatewayRes.inputTokens,
    outputTokens: gatewayRes.outputTokens,
    estimatedCostUsd: gatewayRes.estimatedCostUsd,
    attempts: gatewayRes.attempts
  });
}

function buildTaskPrompts(
  mode: string,
  payload: Record<string, unknown>
): { system: string; user: string; expectJson: boolean } {
  switch (mode) {
    case "niche_report":
      return {
        expectJson: true,
        system:
          "You are a senior YouTube niche strategist. NEVER fabricate search volume, CPM, RPM, or exact competition metrics. Clearly mark strategic observations as estimates. Return ONLY valid JSON.",
        user: `Analyze this YouTube niche request: ${JSON.stringify(payload)}.
Return JSON with keys:
{
  "niche_name": string,
  "sub_niche": string,
  "micro_niche": string,
  "classification": "evergreen" | "trending" | "hybrid",
  "audience_demand_notes": string,
  "competition_notes": string,
  "monetization_potential": string,
  "content_difficulty": "low" | "medium" | "high",
  "production_complexity": "low" | "medium" | "high",
  "long_form_vs_shorts": string,
  "report_json": {
    "target_audience": string,
    "content_opportunities": string[],
    "competitor_landscape": string,
    "monetization_opportunities": string[],
    "potential_risks": string[],
    "recommended_formats": string[],
    "suggested_positioning": string,
    "confidence_note": string
  }
}`
      };

    case "competitor_analysis":
      return {
        expectJson: true,
        system:
          "You are a YouTube competitor analyst. Never claim access to private YouTube Studio analytics. Work strictly from provided public metadata/observations. Return ONLY valid JSON.",
        user: `Analyze this competitor channel context:\n${sanitizeUntrustedPromptData(JSON.stringify(payload))}\nReturn JSON with keys: { "description": string, "publishing_frequency": string, "avg_video_length": string, "title_patterns": string[], "thumbnail_patterns": string[], "content_gaps": string[], "differentiation_plan": string }`
      };

    case "channel_strategy":
      return {
        expectJson: true,
        system:
          "You are a YouTube channel architect. Build ethical, high-retention, sustainable channel positioning without deceptive clickbait. Return ONLY valid JSON.",
        user: `Generate a complete channel positioning & monetization strategy from: ${JSON.stringify(payload)}.
Return JSON with keys: { "positioning_doc_md": string, "monetization_models": string[], "audience_psychology": { "curiosity": string, "open_loops": string, "viewer_motivations": string, "ethical_guardrails": string }, "recommended_frameworks": string[] }`
      };

    case "video_ideas":
      return {
        expectJson: true,
        system: "You are a YouTube creative director. Generate specific, clickable yet honest video ideas. Return ONLY valid JSON.",
        user: `Generate 6 video ideas for: ${JSON.stringify(payload)}.
Return JSON: { "ideas": Array<{ "title": string, "angle": string, "video_type": "long_form" | "shorts", "framework": string, "target_audience": string }> }`
      };

    case "script_full":
      return {
        expectJson: true,
        system:
          "You are an elite faceless YouTube documentary/explainer scriptwriter. Write engaging, cohesive, natural-sounding narration with integrated retention loops (never disjointed). Return ONLY valid JSON.",
        user: `Write a complete script package for: ${JSON.stringify(payload)}.
Return JSON:
{
  "title_suggestions": string[],
  "opening_hooks": string[],
  "content_md": string,
  "scene_breakdown": Array<{ "scene_number": number, "heading": string, "voiceover_text": string, "visual_suggestion": string, "broll_suggestion": string, "on_screen_text": string, "sfx_suggestion": string, "duration_seconds": number }>,
  "retention_loops": string[],
  "ending_cta": string
}`
      };

    case "script_action":
      return {
        expectJson: false,
        system:
          "You are a senior YouTube script editor. Perform only the requested transformation cleanly and return the improved text directly.",
        user: `Action: ${String(payload.action || "rewrite")}. Tone: ${String(payload.tone || "Documentary")}.
Text to transform:
${sanitizeUntrustedPromptData(String(payload.selection || payload.content_md || ""), 12000)}`
      };

    case "script_mine":
      return {
        expectJson: true,
        system:
          "You extract structural storytelling patterns from competitor transcripts WITHOUT copying wording verbatim, and synthesize an original script outline. Return ONLY valid JSON.",
        user: `Analyze structural pacing, hooks, transitions, and CTA placement in this transcript, then produce an original outline on the user's topic (${String(payload.new_topic || "original topic")}):\n${sanitizeUntrustedPromptData(String(payload.transcript || ""), 14000)}\nReturn JSON: { "opening_structure": string, "narrative_progression": string, "pacing_notes": string, "retention_techniques": string[], "cta_placement": string, "original_outline_md": string }`
      };

    case "hooks_generate":
      return {
        expectJson: true,
        system:
          "You write and score high-retention YouTube opening hooks on clarity, relevance, curiosity, and credibility (1-10). Return ONLY valid JSON.",
        user: `Generate 5 hooks for: ${JSON.stringify(payload)}.
Return JSON: { "hooks": Array<{ "category": "curiosity"|"shock"|"mystery"|"question"|"emotional"|"controversial"|"story"|"educational", "hook_text": string, "score_clarity": number, "score_relevance": number, "score_curiosity": number, "score_credibility": number, "notes": string }> }`
      };

    case "thumbnail_concept":
      return {
        expectJson: true,
        system:
          "You are a YouTube thumbnail art director. Create clear, mobile-legible 16:9 thumbnail concepts and detailed image generation prompts. Return ONLY valid JSON.",
        user: `Generate 3 A/B thumbnail concepts for: ${JSON.stringify(payload)}.
Return JSON: { "concepts": Array<{ "ab_variant_label": string, "concept_summary": string, "overlay_text": string, "image_prompt": string, "visual_hierarchy_notes": string }> }`
      };

    case "thumbnail_ctr_review":
      return {
        expectJson: true,
        system:
          "You critique YouTube thumbnails objectively on readability, subject clarity, contrast, curiosity, composition, title alignment, and mobile suitability. Never claim guaranteed CTR predictions. Return ONLY valid JSON.",
        user: `Review this thumbnail setup: ${JSON.stringify(payload)}.
Return JSON: { "readability": number, "subject_clarity": number, "contrast": number, "curiosity": number, "mobile_suitability": number, "title_alignment": number, "suggestions": string[], "disclaimer": "Heuristic visual critique only — actual CTR depends on audience testing in YouTube Studio." }`
      };

    case "production_plan":
      return {
        expectJson: true,
        system: "You are a faceless video post-production director. Return ONLY valid JSON.",
        user: `Build a scene-by-scene B-roll, camera, motion graphic, SFX, and transition plan from: ${sanitizeUntrustedPromptData(JSON.stringify(payload), 10000)}.
Return JSON: { "scenes": Array<{ "scene_order": number, "narration_text": string, "broll_type": string, "main_visual": string, "camera_movement": string, "duration_seconds": number, "transition_type": string, "motion_graphic": string, "sfx_cue": string, "supporting_text": string, "production_notes": string }> }`
      };

    case "seo_pack":
      return {
        expectJson: true,
        system:
          "You are a YouTube search & discovery strategist. Avoid keyword stuffing. Distinguish primary vs secondary keywords. Return ONLY valid JSON.",
        user: `Generate complete YouTube SEO metadata for: ${JSON.stringify(payload)}.
Return JSON: { "primary_title": string, "title_variations": Array<{ "title": string, "angle": string }>, "description_text": string, "primary_keywords": string[], "secondary_keywords": string[], "tags": string[], "hashtags": string[], "chapters": Array<{ "timestamp": string, "title": string }>, "pinned_comment": string, "related_suggestions": string[] }`
      };

    default:
      return {
        expectJson: false,
        system:
          "You are the CREATOR OS Universal Workspace Assistant. Give concise, practical guidance grounded in the user's current project context. Never claim to have published or modified anything without user action.",
        user: `Context: ${JSON.stringify(payload.context || {})}\n\nUser Question: ${String(payload.message || "")}`
      };
  }
}
