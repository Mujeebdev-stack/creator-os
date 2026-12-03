import crypto from "crypto";
import { decryptSecret } from "@/lib/crypto";
import { insertRecord, mutateDb, readDb } from "@/lib/db";
import { getTextAdapter } from "@/lib/ai/adapters/text-adapters";
import {
  AI_PROVIDER_CATALOG,
  TASK_ROUTING_DEFAULTS,
  getProviderDefinition
} from "@/lib/ai/catalog";
import type {
  AIProviderConfigRecord,
  AITaskType,
  AIUsageLogRecord,
  ModelSelectionMode
} from "@/lib/types";

export interface AIGatewayTextRequest {
  workspaceId: string;
  userId: string;
  channelId?: string | null;
  projectRefId?: string | null;
  taskType: AITaskType;
  selectionMode?: ModelSelectionMode;
  preferredProvider?: string;
  preferredModel?: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  confirmedSpend?: boolean;
  allowFallbackWithConsent?: boolean;
}

export interface AIGatewayTextResponse {
  ok: boolean;
  text: string;
  provider: string;
  model: string;
  fallbackUsed: boolean;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  attempts: Array<{ provider: string; model: string; status: "success" | "error"; error?: string }>;
  fallbackCandidate?: { provider: string; model: string };
  errorCode?:
    | "NO_PROVIDER_CONFIGURED"
    | "SPEND_LIMIT_EXCEEDED"
    | "CONFIRMATION_REQUIRED"
    | "FALLBACK_CONSENT_REQUIRED"
    | "ALL_PROVIDERS_FAILED";
  errorMessage?: string;
}

export async function resolveProviderApiKey(
  workspaceId: string,
  providerSlug: string
): Promise<string | null> {
  const db = await readDb();
  const canonicalRow = db.encrypted_credentials.find(
    (s) => s.workspace_id === workspaceId && s.provider_slug === providerSlug
  );
  if (canonicalRow?.encrypted_api_key) {
    try {
      return decryptSecret(canonicalRow.encrypted_api_key);
    } catch {
      return null;
    }
  }
  const secretRow = db.ai_provider_secrets.find(
    (s) => s.workspace_id === workspaceId && s.provider_slug === providerSlug
  );
  if (secretRow?.encrypted_api_key) {
    try {
      return decryptSecret(secretRow.encrypted_api_key);
    } catch {
      return null;
    }
  }
  const def = getProviderDefinition(providerSlug);
  if (def && process.env[def.envVarName]) {
    return process.env[def.envVarName] || null;
  }
  return null;
}

export function estimateCostUsd(
  providerSlug: string,
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const def = getProviderDefinition(providerSlug);
  const model = def?.models.find((m) => m.id === modelId) ?? def?.models[0];
  if (!model) return 0;
  return Number(
    (
      (inputTokens / 1000) * model.costPer1kInputUsd +
      (outputTokens / 1000) * model.costPer1kOutputUsd
    ).toFixed(6)
  );
}

export async function getConfiguredTextCandidates(
  workspaceId: string,
  taskType: AITaskType,
  selectionMode: ModelSelectionMode = "auto",
  preferredProvider?: string,
  preferredModel?: string
): Promise<Array<{ provider: string; model: string; apiKey: string; costScore: number }>> {
  const db = await readDb();
  const wsConfigs = db.ai_providers.filter(
    (p: AIProviderConfigRecord) => p.workspace_id === workspaceId && p.category === "text"
  );

  const textDefs = AI_PROVIDER_CATALOG.filter((p) => p.category === "text");
  const candidates: Array<{
    provider: string;
    model: string;
    apiKey: string;
    costScore: number;
    priority: number;
    tier: "fast" | "balanced" | "flagship";
  }> = [];

  for (const def of textDefs) {
    const cfg = wsConfigs.find((c) => c.provider_slug === def.slug);
    const envKey = process.env[def.envVarName];
    const isEnabled = cfg ? cfg.enabled : Boolean(envKey);
    if (!isEnabled) continue;

    const apiKey = await resolveProviderApiKey(workspaceId, def.slug);
    if (!apiKey) continue;

    const preferredTier = TASK_ROUTING_DEFAULTS[taskType]?.preferredTier ?? "balanced";
    let chosenModel = cfg?.default_model || def.defaultModel;

    if (selectionMode === "cheapest") {
      chosenModel = [...def.models].sort((a, b) => a.costPer1kOutputUsd - b.costPer1kOutputUsd)[0].id;
    } else if (selectionMode === "fastest") {
      chosenModel = def.models.find((m) => m.tier === "fast")?.id ?? def.defaultModel;
    } else if (selectionMode === "best_quality") {
      chosenModel = def.models.find((m) => m.tier === "flagship")?.id ?? def.defaultModel;
    } else if (selectionMode === "auto") {
      chosenModel =
        cfg?.default_model || def.models.find((m) => m.tier === preferredTier)?.id || def.defaultModel;
    }

    if (preferredProvider === def.slug && preferredModel) {
      chosenModel = preferredModel;
    }

    const modelMeta = def.models.find((m) => m.id === chosenModel) ?? def.models[0];
    candidates.push({
      provider: def.slug,
      model: chosenModel,
      apiKey,
      costScore: modelMeta.costPer1kInputUsd + modelMeta.costPer1kOutputUsd,
      priority: cfg?.priority_order ?? 100,
      tier: modelMeta.tier
    });
  }

  candidates.sort((a, b) => {
    if (preferredProvider) {
      if (a.provider === preferredProvider && b.provider !== preferredProvider) return -1;
      if (b.provider === preferredProvider && a.provider !== preferredProvider) return 1;
    }
    if (selectionMode === "cheapest") return a.costScore - b.costScore;
    if (selectionMode === "fastest") {
      const rank = { fast: 0, balanced: 1, flagship: 2 };
      return rank[a.tier] - rank[b.tier];
    }
    if (selectionMode === "best_quality") {
      const rank = { flagship: 0, balanced: 1, fast: 2 };
      return rank[a.tier] - rank[b.tier];
    }
    return a.priority - b.priority;
  });

  return candidates;
}

async function callSingleTextProvider(
  provider: string,
  model: string,
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 2400,
  temperature = 0.65
): Promise<{ text: string; inputTokens: number; outputTokens: number }> {
  const adapter = getTextAdapter(provider);
  if (!adapter) {
    throw new Error(`Unsupported text provider adapter: ${provider}`);
  }
  return adapter.generateText({
    provider,
    model,
    apiKey,
    systemPrompt,
    userPrompt,
    maxTokens,
    temperature
  });
}

export async function runTextGateway(req: AIGatewayTextRequest): Promise<AIGatewayTextResponse> {
  const db = await readDb();
  const workspace = db.workspaces.find((w) => w.id === req.workspaceId);
  const monthlyLimit = workspace?.monthly_spend_limit_usd ?? 50;
  const spendingProtection = workspace?.spending_protection_enabled ?? true;

  const monthPrefix = new Date().toISOString().slice(0, 7);
  const monthSpend = db.ai_usage_logs
    .filter((l) => l.workspace_id === req.workspaceId && l.created_at.startsWith(monthPrefix))
    .reduce((acc, l) => acc + (l.actual_cost_usd ?? l.estimated_cost_usd), 0);

  if (monthSpend >= monthlyLimit) {
    return {
      ok: false,
      text: "",
      provider: "",
      model: "",
      fallbackUsed: false,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      attempts: [],
      errorCode: "SPEND_LIMIT_EXCEEDED",
      errorMessage: `Workspace monthly AI spend limit ($${monthlyLimit.toFixed(2)}) reached ($${monthSpend.toFixed(4)} used). Raise limit in AI Studio or Settings.`
    };
  }

  const candidates = await getConfiguredTextCandidates(
    req.workspaceId,
    req.taskType,
    req.selectionMode ?? "auto",
    req.preferredProvider,
    req.preferredModel
  );

  if (candidates.length === 0) {
    return {
      ok: false,
      text: "",
      provider: "",
      model: "",
      fallbackUsed: false,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      attempts: [],
      errorCode: "NO_PROVIDER_CONFIGURED",
      errorMessage:
        "No AI text provider is enabled with an API key. Configure Gemini, OpenAI, Anthropic, Groq, DeepSeek, or another provider in AI Studio."
    };
  }

  const estInput = Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 4);
  const estOutput = Math.min(req.maxTokens ?? 2000, 1800);
  const projectedCost = estimateCostUsd(candidates[0].provider, candidates[0].model, estInput, estOutput);

  if (spendingProtection && projectedCost > 0.05 && !req.confirmedSpend) {
    return {
      ok: false,
      text: "",
      provider: candidates[0].provider,
      model: candidates[0].model,
      fallbackUsed: false,
      inputTokens: estInput,
      outputTokens: estOutput,
      estimatedCostUsd: projectedCost,
      attempts: [],
      errorCode: "CONFIRMATION_REQUIRED",
      errorMessage: `Estimated operation cost is ~$${projectedCost.toFixed(4)} using ${candidates[0].provider} (${candidates[0].model}). Confirm to proceed.`
    };
  }

  const fallbackFlag = db.feature_flags.find((f) => f.key === "multi_model_fallback");
  const flagEnabled = fallbackFlag ? fallbackFlag.enabled : true;
  // Never silently switch to another provider without explicit user consent
  const toTry = flagEnabled && req.allowFallbackWithConsent ? candidates : [candidates[0]];

  const attempts: AIGatewayTextResponse["attempts"] = [];

  for (let i = 0; i < toTry.length; i++) {
    const candidate = toTry[i];
    try {
      const result = await callSingleTextProvider(
        candidate.provider,
        candidate.model,
        candidate.apiKey,
        req.systemPrompt,
        req.userPrompt,
        req.maxTokens,
        req.temperature
      );
      const cost = estimateCostUsd(
        candidate.provider,
        candidate.model,
        result.inputTokens,
        result.outputTokens
      );
      attempts.push({ provider: candidate.provider, model: candidate.model, status: "success" });

      // Charge only for the single successful completion (never double-charge failed retries)
      const usageLog: AIUsageLogRecord = {
        id: crypto.randomUUID(),
        workspace_id: req.workspaceId,
        user_id: req.userId,
        channel_id: req.channelId ?? null,
        project_ref_id: req.projectRefId ?? null,
        task_type: req.taskType,
        provider_slug: candidate.provider,
        model_id: candidate.model,
        input_tokens: result.inputTokens,
        output_tokens: result.outputTokens,
        image_count: 0,
        audio_seconds: 0,
        estimated_cost_usd: cost,
        actual_cost_usd: null,
        fallback_used: i > 0,
        status: "success",
        error_message: null,
        created_at: new Date().toISOString()
      };
      await insertRecord("ai_usage_logs", usageLog);
      await mutateDb((state) => {
        const creditRow = state.usage_credits.find((c) => c.workspace_id === req.workspaceId);
        if (creditRow) {
          creditRow.used_credits += 1;
          creditRow.updated_at = new Date().toISOString();
        }
      });

      return {
        ok: true,
        text: result.text,
        provider: candidate.provider,
        model: candidate.model,
        fallbackUsed: i > 0,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        estimatedCostUsd: cost,
        attempts
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown provider error";
      attempts.push({
        provider: candidate.provider,
        model: candidate.model,
        status: "error",
        error: message
      });
      await insertRecord("ai_usage_logs", {
        id: crypto.randomUUID(),
        workspace_id: req.workspaceId,
        user_id: req.userId,
        channel_id: req.channelId ?? null,
        project_ref_id: req.projectRefId ?? null,
        task_type: req.taskType,
        provider_slug: candidate.provider,
        model_id: candidate.model,
        input_tokens: 0,
        output_tokens: 0,
        image_count: 0,
        audio_seconds: 0,
        estimated_cost_usd: 0,
        actual_cost_usd: 0,
        fallback_used: i > 0,
        status: "error",
        error_message: message,
        created_at: new Date().toISOString()
      });
    }
  }

  if (!req.allowFallbackWithConsent && flagEnabled && candidates.length > 1) {
    return {
      ok: false,
      text: "",
      provider: candidates[0].provider,
      model: candidates[0].model,
      fallbackUsed: false,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      attempts,
      fallbackCandidate: { provider: candidates[1].provider, model: candidates[1].model },
      errorCode: "FALLBACK_CONSENT_REQUIRED",
      errorMessage: `Primary provider ${candidates[0].provider} (${candidates[0].model}) failed: ${attempts[0]?.error}. Switch to backup provider ${candidates[1].provider} (${candidates[1].model})?`
    };
  }

  return {
    ok: false,
    text: "",
    provider: "",
    model: "",
    fallbackUsed: attempts.length > 1,
    inputTokens: 0,
    outputTokens: 0,
    estimatedCostUsd: 0,
    attempts,
    errorCode: "ALL_PROVIDERS_FAILED",
    errorMessage: attempts.map((a) => `${a.provider}: ${a.error}`).join(" | ")
  };
}

export async function testProviderConnection(
  workspaceId: string,
  providerSlug: string
): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const start = Date.now();
  const def = getProviderDefinition(providerSlug);
  if (!def) {
    return { ok: false, message: "Unknown provider", latencyMs: 0 };
  }

  const apiKey = await resolveProviderApiKey(workspaceId, providerSlug);
  if (!apiKey) {
    return {
      ok: false,
      message: `Missing API key. Save a workspace secret or set ${def.envVarName} on the server.`,
      latencyMs: Date.now() - start
    };
  }

  try {
    if (def.category === "text") {
      await callSingleTextProvider(
        providerSlug,
        def.defaultModel,
        apiKey,
        "Reply with the single word: OK",
        "Connection health check",
        12,
        0
      );
      return { ok: true, message: `Connected (${def.defaultModel})`, latencyMs: Date.now() - start };
    }

    if (providerSlug === "youtube_data") {
      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`YouTube Data API HTTP ${res.status}`);
      return { ok: true, message: "YouTube Data API v3 reachable", latencyMs: Date.now() - start };
    }

    if (providerSlug === "tavily") {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({ api_key: apiKey, query: "YouTube creator economy", max_results: 1 })
      });
      if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`);
      return { ok: true, message: "Tavily Search API reachable", latencyMs: Date.now() - start };
    }

    if (providerSlug === "elevenlabs") {
      const res = await fetch("https://api.elevenlabs.io/v1/voices", {
        headers: { "xi-api-key": apiKey },
        signal: AbortSignal.timeout(15_000)
      });
      if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}`);
      return { ok: true, message: "ElevenLabs voices reachable", latencyMs: Date.now() - start };
    }

    if (providerSlug === "openai_image" || providerSlug === "openai_tts") {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15_000)
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      return { ok: true, message: "OpenAI credentials verified", latencyMs: Date.now() - start };
    }

    return {
      ok: true,
      message: "Credential stored securely on server; ready for live requests.",
      latencyMs: Date.now() - start
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Connection test failed",
      latencyMs: Date.now() - start
    };
  }
}

export async function fetchProviderLiveModels(
  workspaceId: string,
  providerSlug: string
): Promise<{
  ok: boolean;
  models: Array<{ id: string; label: string }>;
  errorMessage?: string;
}> {
  const apiKey = await resolveProviderApiKey(workspaceId, providerSlug);
  if (!apiKey) {
    return {
      ok: false,
      models: [],
      errorMessage: "Save an API key for this provider first to sync live models."
    };
  }

  try {
    if (providerSlug === "gemini" || providerSlug === "gemini_image") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(15_000) }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || `Gemini HTTP ${res.status}`);
      const list = Array.isArray(json?.models) ? json.models : [];
      return {
        ok: true,
        models: list.map((m: { name?: string; displayName?: string }) => {
          const id = String(m.name || "").replace(/^models\//, "");
          return { id, label: m.displayName ? `${m.displayName} (${id})` : id };
        })
      };
    }

    if (providerSlug === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/models", {
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        signal: AbortSignal.timeout(15_000)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || `Anthropic HTTP ${res.status}`);
      const list = Array.isArray(json?.data) ? json.data : [];
      return {
        ok: true,
        models: list.map((m: { id: string; display_name?: string }) => ({
          id: m.id,
          label: m.display_name ? `${m.display_name} (${m.id})` : m.id
        }))
      };
    }

    if (providerSlug === "elevenlabs") {
      const res = await fetch("https://api.elevenlabs.io/v1/models", {
        headers: { "xi-api-key": apiKey },
        signal: AbortSignal.timeout(15_000)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}`);
      const list = Array.isArray(json) ? json : [];
      return {
        ok: true,
        models: list.map((m: { model_id: string; name?: string }) => ({
          id: m.model_id,
          label: m.name ? `${m.name} (${m.model_id})` : m.model_id
        }))
      };
    }

    const modelsEndpoints: Record<string, string> = {
      openai: "https://api.openai.com/v1/models",
      openai_image: "https://api.openai.com/v1/models",
      openai_tts: "https://api.openai.com/v1/models",
      deepseek: "https://api.deepseek.com/models",
      groq: "https://api.groq.com/openai/v1/models",
      mistral: "https://api.mistral.ai/v1/models",
      xai: "https://api.x.ai/v1/models",
      openrouter: "https://openrouter.ai/api/v1/models",
      together: "https://api.together.xyz/v1/models",
      fireworks: "https://api.fireworks.ai/inference/v1/models",
      cohere: "https://api.cohere.com/v1/models"
    };

    const url = modelsEndpoints[providerSlug];
    if (!url) {
      const def = getProviderDefinition(providerSlug);
      return {
        ok: true,
        models: (def?.models || []).map((m) => ({ id: m.id, label: m.label }))
      };
    }

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15_000)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `${providerSlug} HTTP ${res.status}`);
    const list = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.models)
      ? json.models
      : Array.isArray(json)
      ? json
      : [];
    return {
      ok: true,
      models: list
        .slice(0, 100)
        .map((m: { id?: string; name?: string }) => {
          const id = String(m.id || m.name || "");
          return { id, label: m.name && m.name !== id ? `${m.name} (${id})` : id };
        })
        .filter((m: { id: string }) => Boolean(m.id))
    };
  } catch (err) {
    return {
      ok: false,
      models: [],
      errorMessage: err instanceof Error ? err.message : "Failed to fetch live models"
    };
  }
}

export async function generateImageWithConfiguredProvider(params: {
  workspaceId: string;
  userId: string;
  prompt: string;
  preferredProvider?: string;
}): Promise<{
  ok: boolean;
  imageUrl?: string;
  provider?: string;
  model?: string;
  errorMessage?: string;
}> {
  const db = await readDb();
  const imageDefs = AI_PROVIDER_CATALOG.filter((p) => p.category === "image");

  const enabledConfigs = imageDefs.filter((def) => {
    const cfg = db.ai_providers.find(
      (p) => p.workspace_id === params.workspaceId && p.provider_slug === def.slug
    );
    return cfg ? cfg.enabled : Boolean(process.env[def.envVarName]);
  });

  const ordered = params.preferredProvider
    ? [
        ...enabledConfigs.filter((c) => c.slug === params.preferredProvider),
        ...enabledConfigs.filter((c) => c.slug !== params.preferredProvider)
      ]
    : enabledConfigs;

  for (const def of ordered) {
    const apiKey = await resolveProviderApiKey(params.workspaceId, def.slug);
    if (!apiKey) continue;

    try {
      if (def.slug === "openai_image") {
        const res = await fetch("https://api.openai.com/v1/images/generations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          signal: AbortSignal.timeout(60_000),
          body: JSON.stringify({
            model: "dall-e-3",
            prompt: params.prompt,
            size: "1792x1024",
            n: 1
          })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || `OpenAI Image HTTP ${res.status}`);
        const url = json?.data?.[0]?.url || (json?.data?.[0]?.b64_json ? `data:image/png;base64,${json.data[0].b64_json}` : null);
        if (!url) throw new Error("No image returned by OpenAI");

        await insertRecord("ai_usage_logs", {
          id: crypto.randomUUID(),
          workspace_id: params.workspaceId,
          user_id: params.userId,
          channel_id: null,
          project_ref_id: null,
          task_type: "image_generation",
          provider_slug: def.slug,
          model_id: "dall-e-3",
          input_tokens: 0,
          output_tokens: 0,
          image_count: 1,
          audio_seconds: 0,
          estimated_cost_usd: 0.04,
          actual_cost_usd: null,
          fallback_used: false,
          status: "success",
          error_message: null,
          created_at: new Date().toISOString()
        });
        return { ok: true, imageUrl: url, provider: def.slug, model: "dall-e-3" };
      }

      if (def.slug === "flux") {
        const res = await fetch("https://api.together.xyz/v1/images/generations", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          signal: AbortSignal.timeout(60_000),
          body: JSON.stringify({
            model: "black-forest-labs/FLUX.1-schnell",
            prompt: params.prompt,
            width: 1280,
            height: 720,
            n: 1,
            response_format: "b64_json"
          })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || `FLUX HTTP ${res.status}`);
        const b64 = json?.data?.[0]?.b64_json;
        if (!b64) throw new Error("No image returned by FLUX");
        return {
          ok: true,
          imageUrl: `data:image/png;base64,${b64}`,
          provider: def.slug,
          model: "FLUX.1-schnell"
        };
      }
    } catch (err) {
      await insertRecord("ai_usage_logs", {
        id: crypto.randomUUID(),
        workspace_id: params.workspaceId,
        user_id: params.userId,
        channel_id: null,
        project_ref_id: null,
        task_type: "image_generation",
        provider_slug: def.slug,
        model_id: def.defaultModel,
        input_tokens: 0,
        output_tokens: 0,
        image_count: 0,
        audio_seconds: 0,
        estimated_cost_usd: 0,
        actual_cost_usd: 0,
        fallback_used: false,
        status: "error",
        error_message: err instanceof Error ? err.message : "Image error",
        created_at: new Date().toISOString()
      });
    }
  }

  return {
    ok: false,
    errorMessage:
      "No image generation provider is configured with an active key. Your thumbnail prompt was saved, and you can enable OpenAI Image, FLUX, Stability AI, Gemini Imagen, or Replicate in AI Studio."
  };
}

export async function generateVoiceoverWithConfiguredProvider(params: {
  workspaceId: string;
  userId: string;
  provider: string;
  voiceId: string;
  text: string;
  format: "mp3" | "wav";
  speed?: number;
}): Promise<{
  ok: boolean;
  audioDataUrl?: string;
  durationSeconds?: number;
  estimatedCostUsd?: number;
  errorMessage?: string;
}> {
  const apiKey = await resolveProviderApiKey(params.workspaceId, params.provider);
  if (!apiKey) {
    return {
      ok: false,
      errorMessage: `Provider "${params.provider}" is not configured with an API key. Configure it in AI Studio.`
    };
  }

  const wordCount = params.text.trim().split(/\s+/).filter(Boolean).length;
  const estDuration = Math.max(2, Math.round((wordCount / 2.4) / (params.speed ?? 1)));

  try {
    if (params.provider === "openai_tts") {
      const res = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          model: "tts-1",
          input: params.text.slice(0, 4096),
          voice: params.voiceId || "onyx",
          response_format: params.format,
          speed: params.speed ?? 1
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`OpenAI TTS HTTP ${res.status}: ${errText.slice(0, 180)}`);
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      const mime = params.format === "wav" ? "audio/wav" : "audio/mpeg";
      const cost = Number(((params.text.length / 1000) * 0.015).toFixed(4));
      await insertRecord("ai_usage_logs", {
        id: crypto.randomUUID(),
        workspace_id: params.workspaceId,
        user_id: params.userId,
        channel_id: null,
        project_ref_id: null,
        task_type: "voice_generation",
        provider_slug: "openai_tts",
        model_id: "tts-1",
        input_tokens: 0,
        output_tokens: 0,
        image_count: 0,
        audio_seconds: estDuration,
        estimated_cost_usd: cost,
        actual_cost_usd: null,
        fallback_used: false,
        status: "success",
        error_message: null,
        created_at: new Date().toISOString()
      });
      return {
        ok: true,
        audioDataUrl: `data:${mime};base64,${buffer.toString("base64")}`,
        durationSeconds: estDuration,
        estimatedCostUsd: cost
      };
    }

    if (params.provider === "elevenlabs") {
      const voice = params.voiceId || "21m00Tcm4TlvDq8ikWAM";
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey
        },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          text: params.text.slice(0, 5000),
          model_id: "eleven_multilingual_v2"
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`ElevenLabs HTTP ${res.status}: ${errText.slice(0, 180)}`);
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      const cost = Number(((params.text.length / 1000) * 0.1).toFixed(4));
      return {
        ok: true,
        audioDataUrl: `data:audio/mpeg;base64,${buffer.toString("base64")}`,
        durationSeconds: estDuration,
        estimatedCostUsd: cost
      };
    }

    if (params.provider === "google_tts") {
      const res = await fetch(
        `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(45_000),
          body: JSON.stringify({
            input: { text: params.text.slice(0, 4800) },
            voice: {
              languageCode: params.voiceId?.slice(0, 5) || "en-US",
              name: params.voiceId || "en-US-Neural2-D"
            },
            audioConfig: {
              audioEncoding: params.format === "wav" ? "LINEAR16" : "MP3",
              speakingRate: params.speed ?? 1
            }
          })
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || `Google TTS HTTP ${res.status}`);
      const mime = params.format === "wav" ? "audio/wav" : "audio/mpeg";
      return {
        ok: true,
        audioDataUrl: `data:${mime};base64,${json.audioContent}`,
        durationSeconds: estDuration,
        estimatedCostUsd: Number(((params.text.length / 1000) * 0.016).toFixed(4))
      };
    }

    return { ok: false, errorMessage: `Unsupported TTS provider: ${params.provider}` };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Voiceover generation failed"
    };
  }
}
