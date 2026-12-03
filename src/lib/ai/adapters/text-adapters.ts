import type { AIProviderAdapter, TextAdapterRequest, TextAdapterResponse } from "./types";

const OPENAI_COMPATIBLE_ENDPOINTS: Record<string, string> = {
  openai: "https://api.openai.com/v1/chat/completions",
  deepseek: "https://api.deepseek.com/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  mistral: "https://api.mistral.ai/v1/chat/completions",
  xai: "https://api.x.ai/v1/chat/completions",
  perplexity: "https://api.perplexity.ai/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  together: "https://api.together.xyz/v1/chat/completions",
  fireworks: "https://api.fireworks.ai/inference/v1/chat/completions",
  manus: "https://api.manus.im/v1/chat/completions"
};

function createOpenAICompatibleAdapter(slug: string, endpoint: string): AIProviderAdapter {
  return {
    slug,
    async generateText(req: TextAdapterRequest): Promise<TextAdapterResponse> {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${req.apiKey}`
      };
      if (slug === "openrouter") {
        headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        headers["X-Title"] = "CREATOR OS";
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          model: req.model,
          temperature: req.temperature,
          max_tokens: req.maxTokens,
          messages: [
            { role: "system", content: req.systemPrompt },
            { role: "user", content: req.userPrompt }
          ]
        })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || `${slug} API HTTP ${res.status}`);
      }
      const text = json?.choices?.[0]?.message?.content ?? "";
      const inputTokens =
        json?.usage?.prompt_tokens ?? Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 4);
      const outputTokens = json?.usage?.completion_tokens ?? Math.ceil(text.length / 4);
      return { text, inputTokens, outputTokens };
    }
  };
}

const geminiAdapter: AIProviderAdapter = {
  slug: "gemini",
  async generateText(req: TextAdapterRequest): Promise<TextAdapterResponse> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      req.model
    )}:generateContent?key=${encodeURIComponent(req.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: req.userPrompt }] }],
        generationConfig: { temperature: req.temperature, maxOutputTokens: req.maxTokens }
      })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || `Gemini API HTTP ${res.status}`);
    }
    const text =
      json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") || "";
    const inputTokens =
      json?.usageMetadata?.promptTokenCount ??
      Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 4);
    const outputTokens = json?.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4);
    return { text, inputTokens, outputTokens };
  }
};

const anthropicAdapter: AIProviderAdapter = {
  slug: "anthropic",
  async generateText(req: TextAdapterRequest): Promise<TextAdapterResponse> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": req.apiKey,
        "anthropic-version": "2023-06-01"
      },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model: req.model,
        max_tokens: req.maxTokens,
        temperature: req.temperature,
        system: req.systemPrompt,
        messages: [{ role: "user", content: req.userPrompt }]
      })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || `Anthropic API HTTP ${res.status}`);
    }
    const text = json?.content?.map((c: { text?: string }) => c.text ?? "").join("") || "";
    const inputTokens =
      json?.usage?.input_tokens ?? Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 4);
    const outputTokens = json?.usage?.output_tokens ?? Math.ceil(text.length / 4);
    return { text, inputTokens, outputTokens };
  }
};

const cohereAdapter: AIProviderAdapter = {
  slug: "cohere",
  async generateText(req: TextAdapterRequest): Promise<TextAdapterResponse> {
    const res = await fetch("https://api.cohere.com/v2/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${req.apiKey}`
      },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model: req.model,
        messages: [
          { role: "system", content: req.systemPrompt },
          { role: "user", content: req.userPrompt }
        ]
      })
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.message || `Cohere API HTTP ${res.status}`);
    }
    const text = json?.message?.content?.map((c: { text?: string }) => c.text ?? "").join("") || "";
    const inputTokens =
      json?.usage?.tokens?.input_tokens ??
      Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 4);
    const outputTokens = json?.usage?.tokens?.output_tokens ?? Math.ceil(text.length / 4);
    return { text, inputTokens, outputTokens };
  }
};

const TEXT_ADAPTER_REGISTRY = new Map<string, AIProviderAdapter>([
  ["gemini", geminiAdapter],
  ["anthropic", anthropicAdapter],
  ["cohere", cohereAdapter],
  ...Object.entries(OPENAI_COMPATIBLE_ENDPOINTS).map(
    ([slug, url]) => [slug, createOpenAICompatibleAdapter(slug, url)] as const
  )
]);

export function registerTextAdapter(adapter: AIProviderAdapter) {
  TEXT_ADAPTER_REGISTRY.set(adapter.slug, adapter);
}

export function getTextAdapter(slug: string): AIProviderAdapter | undefined {
  return TEXT_ADAPTER_REGISTRY.get(slug);
}

export function listRegisteredTextAdapters(): string[] {
  return Array.from(TEXT_ADAPTER_REGISTRY.keys());
}
