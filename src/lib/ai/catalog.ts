import type { AIProviderCategory, AITaskType, ModelSelectionMode } from "@/lib/types";

export interface ProviderDefinition {
  slug: string;
  name: string;
  category: AIProviderCategory;
  description: string;
  envVarName: string;
  docsUrl: string;
  defaultModel: string;
  models: Array<{
    id: string;
    label: string;
    tier: "fast" | "balanced" | "flagship";
    costPer1kInputUsd: number;
    costPer1kOutputUsd: number;
  }>;
  supportsTest: boolean;
}

export const AI_PROVIDER_CATALOG: ProviderDefinition[] = [
  // --- TEXT & REASONING (All 13 Providers with Latest 2026 & Classic Models) ---
  {
    slug: "gemini",
    name: "Google Gemini API",
    category: "text",
    description: "Gemini 3.x & 2.5 models via Google Generative Language API.",
    envVarName: "GEMINI_API_KEY",
    docsUrl: "https://ai.google.dev/gemini-api/docs",
    defaultModel: "gemini-3-flash-preview",
    models: [
      { id: "gemini-3-flash-preview", label: "Gemini 3 Flash Preview (Recommended)", tier: "balanced", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "gemini-3.1-flash-lite-preview", label: "Gemini 3.1 Flash-Lite Preview", tier: "fast", costPer1kInputUsd: 0.000075, costPer1kOutputUsd: 0.0003 },
      { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Preview (Paid Tier)", tier: "flagship", costPer1kInputUsd: 0.00125, costPer1kOutputUsd: 0.005 },
      { id: "gemini-4-carbon", label: "Gemini 4 Carbon (Frontier Flagship)", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "gemini-4-argon", label: "Gemini 4 Argon (Reasoning)", tier: "flagship", costPer1kInputUsd: 0.0015, costPer1kOutputUsd: 0.006 },
      { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen (Fast Agentic)", tier: "balanced", costPer1kInputUsd: 0.0004, costPer1kOutputUsd: 0.0016 },
      { id: "gemini-4-neon", label: "Gemini 4 Neon (Deep Context)", tier: "flagship", costPer1kInputUsd: 0.0015, costPer1kOutputUsd: 0.006 },
      { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", tier: "balanced", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0008 },
      { id: "gemini-3.8-live", label: "Gemini 3.8 Live", tier: "balanced", costPer1kInputUsd: 0.00025, costPer1kOutputUsd: 0.001 },
      { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash", tier: "fast", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash", tier: "fast", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", tier: "fast", costPer1kInputUsd: 0.000075, costPer1kOutputUsd: 0.0003 },
      { id: "gemini-flash-latest", label: "Gemini Flash Latest", tier: "balanced", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", tier: "flagship", costPer1kInputUsd: 0.00125, costPer1kOutputUsd: 0.005 },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", tier: "balanced", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", tier: "fast", costPer1kInputUsd: 0.000075, costPer1kOutputUsd: 0.0003 }
    ],
    supportsTest: true
  },
  {
    slug: "openai",
    name: "OpenAI API",
    category: "text",
    description: "GPT-6, GPT-5, GPT-4.1, GPT-4o, and o3/o4-mini reasoning series.",
    envVarName: "OPENAI_API_KEY",
    docsUrl: "https://platform.openai.com/docs",
    defaultModel: "gpt-5-mini",
    models: [
      { id: "gpt-6.2-astra", label: "GPT-6.2 Astra (Latest Flagship)", tier: "flagship", costPer1kInputUsd: 0.005, costPer1kOutputUsd: 0.02 },
      { id: "gpt-6.2-sol", label: "GPT-6.2 Sol (Balanced)", tier: "balanced", costPer1kInputUsd: 0.0015, costPer1kOutputUsd: 0.006 },
      { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", tier: "flagship", costPer1kInputUsd: 0.004, costPer1kOutputUsd: 0.016 },
      { id: "gpt-5.4", label: "GPT-5.4", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "gpt-5.3-codex", label: "GPT-5.3 Codex", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "gpt-5.2", label: "GPT-5.2", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.008 },
      { id: "gpt-5.1", label: "GPT-5.1", tier: "balanced", costPer1kInputUsd: 0.0015, costPer1kOutputUsd: 0.006 },
      { id: "gpt-5-pro", label: "GPT-5 Pro", tier: "flagship", costPer1kInputUsd: 0.005, costPer1kOutputUsd: 0.02 },
      { id: "gpt-5", label: "GPT-5", tier: "flagship", costPer1kInputUsd: 0.00125, costPer1kOutputUsd: 0.01 },
      { id: "gpt-5-mini", label: "GPT-5 Mini (Fast)", tier: "balanced", costPer1kInputUsd: 0.00025, costPer1kOutputUsd: 0.002 },
      { id: "gpt-5-nano", label: "GPT-5 Nano (Ultra Fast)", tier: "fast", costPer1kInputUsd: 0.00005, costPer1kOutputUsd: 0.0004 },
      { id: "gpt-4.1", label: "GPT-4.1", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.008 },
      { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", tier: "balanced", costPer1kInputUsd: 0.0004, costPer1kOutputUsd: 0.0016 },
      { id: "gpt-4.1-nano", label: "GPT-4.1 Nano", tier: "fast", costPer1kInputUsd: 0.0001, costPer1kOutputUsd: 0.0004 },
      { id: "gpt-4o", label: "GPT-4o", tier: "balanced", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "gpt-4o-mini", label: "GPT-4o Mini", tier: "fast", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "o3-pro", label: "o3 Pro", tier: "flagship", costPer1kInputUsd: 0.02, costPer1kOutputUsd: 0.08 },
      { id: "o3", label: "o3 Reasoning", tier: "flagship", costPer1kInputUsd: 0.01, costPer1kOutputUsd: 0.04 },
      { id: "o4-mini", label: "o4-mini", tier: "balanced", costPer1kInputUsd: 0.0011, costPer1kOutputUsd: 0.0044 },
      { id: "o3-mini", label: "o3-mini", tier: "balanced", costPer1kInputUsd: 0.0011, costPer1kOutputUsd: 0.0044 }
    ],
    supportsTest: true
  },
  {
    slug: "anthropic",
    name: "Anthropic Claude API",
    category: "text",
    description: "Claude Fable 5.2, Opus/Sonnet/Haiku 5.5, and Claude 4.x models.",
    envVarName: "ANTHROPIC_API_KEY",
    docsUrl: "https://docs.anthropic.com",
    defaultModel: "claude-sonnet-5-5",
    models: [
      { id: "claude-fable-5-2", label: "Claude Fable 5.2 (Latest Flagship)", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-fable-5-1", label: "Claude Fable 5.1", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-fable-5", label: "Claude Fable 5", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-opus-5-5", label: "Claude Opus 5.5 (1M Context)", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-opus-5", label: "Claude Opus 5", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (Balanced)", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-sonnet-5", label: "Claude Sonnet 5", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (Fast)", tier: "fast", costPer1kInputUsd: 0.0008, costPer1kOutputUsd: 0.004 },
      { id: "claude-opus-4-8", label: "Claude Opus 4.8", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-opus-4-7", label: "Claude Opus 4.7", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-opus-4-6", label: "Claude Opus 4.6", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5", tier: "fast", costPer1kInputUsd: 0.0008, costPer1kOutputUsd: 0.004 },
      { id: "claude-opus-4-20250514", label: "Claude Opus 4", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-3-7-sonnet-latest", label: "Claude 3.7 Sonnet", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-3-5-sonnet-latest", label: "Claude 3.5 Sonnet", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku", tier: "fast", costPer1kInputUsd: 0.0008, costPer1kOutputUsd: 0.004 }
    ],
    supportsTest: true
  },
  {
    slug: "deepseek",
    name: "DeepSeek API",
    category: "text",
    description: "DeepSeek V3.2, V3.1-Think, and R1 Reasoner via OpenAI-compatible API.",
    envVarName: "DEEPSEEK_API_KEY",
    docsUrl: "https://api-docs.deepseek.com",
    defaultModel: "deepseek-chat",
    models: [
      { id: "deepseek-chat", label: "DeepSeek Chat (Latest V3.2)", tier: "balanced", costPer1kInputUsd: 0.00027, costPer1kOutputUsd: 0.0011 },
      { id: "deepseek-reasoner", label: "DeepSeek Reasoner (Latest R1)", tier: "flagship", costPer1kInputUsd: 0.00055, costPer1kOutputUsd: 0.00219 },
      { id: "DeepSeek-V3.2", label: "DeepSeek V3.2 Explicit", tier: "balanced", costPer1kInputUsd: 0.00027, costPer1kOutputUsd: 0.0011 },
      { id: "DeepSeek-V3.1-Think", label: "DeepSeek V3.1 Think", tier: "flagship", costPer1kInputUsd: 0.00055, costPer1kOutputUsd: 0.00219 },
      { id: "DeepSeek-V3.1", label: "DeepSeek V3.1", tier: "balanced", costPer1kInputUsd: 0.00027, costPer1kOutputUsd: 0.0011 },
      { id: "DeepSeek-R1-0528", label: "DeepSeek R1-0528", tier: "flagship", costPer1kInputUsd: 0.00055, costPer1kOutputUsd: 0.00219 }
    ],
    supportsTest: true
  },
  {
    slug: "groq",
    name: "Groq API",
    category: "text",
    description: "Ultra-low-latency Llama 4 Maverick/Scout, GPT-OSS-120B, Llama 3.3, Qwen, and DeepSeek R1.",
    envVarName: "GROQ_API_KEY",
    docsUrl: "https://console.groq.com/docs",
    defaultModel: "meta-llama/llama-4-maverick-17b-128e-instruct",
    models: [
      { id: "meta-llama/llama-4-maverick-17b-128e-instruct", label: "Llama 4 Maverick 17B (Flagship)", tier: "flagship", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0006 },
      { id: "meta-llama/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B (Balanced)", tier: "balanced", costPer1kInputUsd: 0.00011, costPer1kOutputUsd: 0.00034 },
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Groq)", tier: "flagship", costPer1kInputUsd: 0.0003, costPer1kOutputUsd: 0.0008 },
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B Versatile", tier: "balanced", costPer1kInputUsd: 0.00059, costPer1kOutputUsd: 0.00079 },
      { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant (Fast)", tier: "fast", costPer1kInputUsd: 0.00005, costPer1kOutputUsd: 0.00008 },
      { id: "deepseek-r1-distill-llama-70b", label: "DeepSeek R1 Distill 70B", tier: "flagship", costPer1kInputUsd: 0.00075, costPer1kOutputUsd: 0.00099 },
      { id: "qwen-qwq-32b", label: "Qwen QwQ 32B", tier: "balanced", costPer1kInputUsd: 0.00029, costPer1kOutputUsd: 0.00039 },
      { id: "mixtral-8x7b-32768", label: "Mixtral 8x7B", tier: "fast", costPer1kInputUsd: 0.00024, costPer1kOutputUsd: 0.00024 },
      { id: "gemma2-9b-it", label: "Gemma 2 9B", tier: "fast", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0002 }
    ],
    supportsTest: true
  },
  {
    slug: "mistral",
    name: "Mistral API",
    category: "text",
    description: "Mistral Large 4 (1M multimodal MoE), Medium, Small, Ministral, Codestral, and Pixtral.",
    envVarName: "MISTRAL_API_KEY",
    docsUrl: "https://docs.mistral.ai",
    defaultModel: "mistral-large-4",
    models: [
      { id: "mistral-large-4", label: "Mistral Large 4 (Latest Flagship)", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.006 },
      { id: "mistral-large-4-0", label: "Mistral Large 4.0", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.006 },
      { id: "mistral-large-latest", label: "Mistral Large Latest", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.006 },
      { id: "mistral-medium-latest", label: "Mistral Medium", tier: "balanced", costPer1kInputUsd: 0.0004, costPer1kOutputUsd: 0.002 },
      { id: "mistral-small-latest", label: "Mistral Small (Fast)", tier: "fast", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0006 },
      { id: "ministral-8b-latest", label: "Ministral 8B", tier: "fast", costPer1kInputUsd: 0.0001, costPer1kOutputUsd: 0.0001 },
      { id: "pixtral-large-latest", label: "Pixtral Large", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.006 },
      { id: "codestral-latest", label: "Codestral", tier: "balanced", costPer1kInputUsd: 0.0003, costPer1kOutputUsd: 0.0009 },
      { id: "open-mistral-nemo", label: "Mistral Nemo", tier: "fast", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.00015 }
    ],
    supportsTest: true
  },
  {
    slug: "xai",
    name: "xAI Grok API",
    category: "text",
    description: "Grok 4.7 / 4.6 / 4.5, Grok 3, and Grok 3 Mini models via xAI API.",
    envVarName: "XAI_API_KEY",
    docsUrl: "https://docs.x.ai",
    defaultModel: "grok-4.7",
    models: [
      { id: "grok-4.7", label: "Grok 4.7 (Latest Flagship)", tier: "flagship", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "grok-4.6", label: "Grok 4.6", tier: "flagship", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "grok-4.5", label: "Grok 4.5", tier: "balanced", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.01 },
      { id: "grok-4.3", label: "Grok 4.3", tier: "balanced", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.01 },
      { id: "grok-3", label: "Grok 3", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "grok-3-mini", label: "Grok 3 Mini (Fast)", tier: "fast", costPer1kInputUsd: 0.0003, costPer1kOutputUsd: 0.0005 },
      { id: "grok-2-latest", label: "Grok 2 Latest", tier: "fast", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.01 }
    ],
    supportsTest: true
  },
  {
    slug: "perplexity",
    name: "Perplexity Sonar API",
    category: "text",
    description: "Web-grounded Sonar models for real-time research and citations.",
    envVarName: "PERPLEXITY_API_KEY",
    docsUrl: "https://docs.perplexity.ai",
    defaultModel: "sonar-pro",
    models: [
      { id: "sonar", label: "Sonar (Fast Search)", tier: "fast", costPer1kInputUsd: 0.001, costPer1kOutputUsd: 0.001 },
      { id: "sonar-pro", label: "Sonar Pro (Deep Search)", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "sonar-reasoning-pro", label: "Sonar Reasoning Pro", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.008 }
    ],
    supportsTest: true
  },
  {
    slug: "openrouter",
    name: "OpenRouter",
    category: "text",
    description: "Unified router across Gemini 4, GPT-6/5, Claude 5, DeepSeek V3.2/R1, Grok 4.7, and Llama 4.",
    envVarName: "OPENROUTER_API_KEY",
    docsUrl: "https://openrouter.ai/docs",
    defaultModel: "google/gemini-3.8-flash",
    models: [
      { id: "google/gemini-4-carbon", label: "Gemini 4 Carbon (OpenRouter)", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash (OpenRouter)", tier: "fast", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0008 },
      { id: "anthropic/claude-fable-5-2", label: "Claude Fable 5.2 (OpenRouter)", tier: "flagship", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0.075 },
      { id: "anthropic/claude-sonnet-5-5", label: "Claude Sonnet 5.5 (OpenRouter)", tier: "balanced", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "openai/gpt-6.2-astra", label: "GPT-6.2 Astra (OpenRouter)", tier: "flagship", costPer1kInputUsd: 0.005, costPer1kOutputUsd: 0.02 },
      { id: "openai/gpt-5", label: "GPT-5 (OpenRouter)", tier: "balanced", costPer1kInputUsd: 0.00125, costPer1kOutputUsd: 0.01 },
      { id: "openai/gpt-4.1", label: "GPT-4.1 (OpenRouter)", tier: "balanced", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.008 },
      { id: "deepseek/deepseek-v3.2", label: "DeepSeek V3.2 (OpenRouter)", tier: "balanced", costPer1kInputUsd: 0.00027, costPer1kOutputUsd: 0.0011 },
      { id: "deepseek/deepseek-r1", label: "DeepSeek R1 (OpenRouter)", tier: "flagship", costPer1kInputUsd: 0.00055, costPer1kOutputUsd: 0.00219 },
      { id: "x-ai/grok-4.7", label: "Grok 4.7 (OpenRouter)", tier: "flagship", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.015 },
      { id: "meta-llama/llama-4-maverick", label: "Llama 4 Maverick (OpenRouter)", tier: "balanced", costPer1kInputUsd: 0.0002, costPer1kOutputUsd: 0.0006 },
      { id: "qwen/qwen-2.5-72b-instruct", label: "Qwen 2.5 72B (OpenRouter)", tier: "fast", costPer1kInputUsd: 0.00035, costPer1kOutputUsd: 0.0004 }
    ],
    supportsTest: true
  },
  {
    slug: "together",
    name: "Together AI",
    category: "text",
    description: "Llama 4, DeepSeek V3.2 / R1, Qwen 2.5, and Mixtral serverless endpoints.",
    envVarName: "TOGETHER_API_KEY",
    docsUrl: "https://docs.together.ai",
    defaultModel: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8",
    models: [
      { id: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8", label: "Llama 4 Maverick 17B", tier: "flagship", costPer1kInputUsd: 0.00027, costPer1kOutputUsd: 0.00085 },
      { id: "meta-llama/Llama-4-Scout-17B-16E-Instruct", label: "Llama 4 Scout 17B (Fast)", tier: "fast", costPer1kInputUsd: 0.00018, costPer1kOutputUsd: 0.00059 },
      { id: "deepseek-ai/DeepSeek-V3.2", label: "DeepSeek V3.2", tier: "balanced", costPer1kInputUsd: 0.00125, costPer1kOutputUsd: 0.00125 },
      { id: "deepseek-ai/DeepSeek-R1-0528", label: "DeepSeek R1-0528", tier: "flagship", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.007 },
      { id: "meta-llama/Llama-3.3-70B-Instruct-Turbo", label: "Llama 3.3 70B Turbo", tier: "balanced", costPer1kInputUsd: 0.00088, costPer1kOutputUsd: 0.00088 },
      { id: "meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo", label: "Llama 3.1 405B Turbo", tier: "flagship", costPer1kInputUsd: 0.0035, costPer1kOutputUsd: 0.0035 },
      { id: "Qwen/Qwen2.5-72B-Instruct-Turbo", label: "Qwen 2.5 72B Turbo", tier: "balanced", costPer1kInputUsd: 0.0012, costPer1kOutputUsd: 0.0012 },
      { id: "mistralai/Mixtral-8x22B-Instruct-v0.1", label: "Mixtral 8x22B", tier: "balanced", costPer1kInputUsd: 0.0012, costPer1kOutputUsd: 0.0012 }
    ],
    supportsTest: true
  },
  {
    slug: "fireworks",
    name: "Fireworks AI",
    category: "text",
    description: "Fast serverless inference for Llama 4, DeepSeek V3.2/R1, and Qwen models.",
    envVarName: "FIREWORKS_API_KEY",
    docsUrl: "https://docs.fireworks.ai",
    defaultModel: "accounts/fireworks/models/llama4-maverick-instruct-basic",
    models: [
      { id: "accounts/fireworks/models/llama4-maverick-instruct-basic", label: "Llama 4 Maverick", tier: "flagship", costPer1kInputUsd: 0.00022, costPer1kOutputUsd: 0.00088 },
      { id: "accounts/fireworks/models/llama4-scout-instruct-basic", label: "Llama 4 Scout (Fast)", tier: "fast", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "accounts/fireworks/models/deepseek-v3", label: "DeepSeek V3", tier: "balanced", costPer1kInputUsd: 0.0009, costPer1kOutputUsd: 0.0009 },
      { id: "accounts/fireworks/models/deepseek-r1", label: "DeepSeek R1", tier: "flagship", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.008 },
      { id: "accounts/fireworks/models/llama-v3p3-70b-instruct", label: "Llama 3.3 70B Instruct", tier: "balanced", costPer1kInputUsd: 0.0009, costPer1kOutputUsd: 0.0009 },
      { id: "accounts/fireworks/models/qwen2p5-72b-instruct", label: "Qwen 2.5 72B Instruct", tier: "balanced", costPer1kInputUsd: 0.0009, costPer1kOutputUsd: 0.0009 }
    ],
    supportsTest: true
  },
  {
    slug: "cohere",
    name: "Cohere API",
    category: "text",
    description: "Command A, Command R+, and Command R models for grounded synthesis.",
    envVarName: "COHERE_API_KEY",
    docsUrl: "https://docs.cohere.com",
    defaultModel: "command-a-03-2025",
    models: [
      { id: "command-a-03-2025", label: "Command A (Flagship)", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "command-r-plus", label: "Command R+ (Research)", tier: "flagship", costPer1kInputUsd: 0.0025, costPer1kOutputUsd: 0.01 },
      { id: "command-r", label: "Command R (Balanced)", tier: "balanced", costPer1kInputUsd: 0.00015, costPer1kOutputUsd: 0.0006 },
      { id: "command-r7b-12-2024", label: "Command R7B (Fast)", tier: "fast", costPer1kInputUsd: 0.0000375, costPer1kOutputUsd: 0.00015 }
    ],
    supportsTest: true
  },
  {
    slug: "manus",
    name: "Manus API",
    category: "text",
    description: "Autonomous task execution API when the user's account has Manus API access.",
    envVarName: "MANUS_API_KEY",
    docsUrl: "https://manus.im",
    defaultModel: "manus-1",
    models: [
      { id: "manus-1", label: "Manus 1 (Task Agent)", tier: "flagship", costPer1kInputUsd: 0.002, costPer1kOutputUsd: 0.008 },
      { id: "manus-1-lite", label: "Manus 1 Lite (Fast)", tier: "fast", costPer1kInputUsd: 0.0008, costPer1kOutputUsd: 0.003 }
    ],
    supportsTest: true
  },

  // --- IMAGE GENERATION ---
  {
    slug: "openai_image",
    name: "OpenAI Image Generation",
    category: "image",
    description: "GPT Image 2.6 / 2.5 (Sunburst & Flare), GPT Image 1, and DALL-E 3.",
    envVarName: "OPENAI_API_KEY",
    docsUrl: "https://platform.openai.com/docs/guides/images",
    defaultModel: "gpt-image-2.6-flare",
    models: [
      { id: "gpt-image-2.6-sunburst", label: "GPT Image 2.6 Sunburst (Precision)", tier: "flagship", costPer1kInputUsd: 0.05, costPer1kOutputUsd: 0.05 },
      { id: "gpt-image-2.6-flare", label: "GPT Image 2.6 Flare (Latest)", tier: "balanced", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0.03 },
      { id: "gpt-image-2.5-sunburst", label: "GPT Image 2.5 Sunburst", tier: "flagship", costPer1kInputUsd: 0.04, costPer1kOutputUsd: 0.04 },
      { id: "gpt-image-2.5-flare", label: "GPT Image 2.5 Flare", tier: "balanced", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0.03 },
      { id: "gpt-image-1", label: "GPT Image 1", tier: "balanced", costPer1kInputUsd: 0.04, costPer1kOutputUsd: 0.04 },
      { id: "dall-e-3", label: "DALL-E 3 HD", tier: "fast", costPer1kInputUsd: 0.04, costPer1kOutputUsd: 0.04 }
    ],
    supportsTest: true
  },
  {
    slug: "gemini_image",
    name: "Gemini Image Generation",
    category: "image",
    description: "Gemini 3.1 Flash Image (Nano Banana 2) & Gemini native image generation.",
    envVarName: "GEMINI_API_KEY",
    docsUrl: "https://ai.google.dev/gemini-api/docs/image-generation",
    defaultModel: "gemini-3.1-flash-image-preview",
    models: [
      { id: "gemini-3.1-flash-image-preview", label: "Gemini 3.1 Flash Image (Nano Banana 2)", tier: "flagship", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0.03 },
      { id: "gemini-2.0-flash-exp-image-generation", label: "Gemini 2.0 Flash Image", tier: "balanced", costPer1kInputUsd: 0.02, costPer1kOutputUsd: 0.02 },
      { id: "imagen-3.0-generate-002", label: "Imagen 3 Legacy", tier: "fast", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0.03 }
    ],
    supportsTest: true
  },
  {
    slug: "flux",
    name: "FLUX (FLUX.2 & FLUX.1)",
    category: "image",
    description: "FLUX.2 [max]/[pro]/[flex]/[dev] and FLUX.1 Schnell/Pro generation.",
    envVarName: "TOGETHER_API_KEY",
    docsUrl: "https://docs.together.ai/docs/images-overview",
    defaultModel: "black-forest-labs/FLUX.2-pro",
    models: [
      { id: "black-forest-labs/FLUX.2-pro", label: "FLUX.2 Pro (Latest)", tier: "flagship", costPer1kInputUsd: 0.045, costPer1kOutputUsd: 0.045 },
      { id: "black-forest-labs/FLUX.2-dev", label: "FLUX.2 Dev", tier: "balanced", costPer1kInputUsd: 0.025, costPer1kOutputUsd: 0.025 },
      { id: "black-forest-labs/FLUX.1.1-pro-ultra", label: "FLUX 1.1 Pro Ultra", tier: "flagship", costPer1kInputUsd: 0.06, costPer1kOutputUsd: 0.06 },
      { id: "black-forest-labs/FLUX.1.1-pro", label: "FLUX 1.1 Pro", tier: "balanced", costPer1kInputUsd: 0.04, costPer1kOutputUsd: 0.04 },
      { id: "black-forest-labs/FLUX.1-schnell", label: "FLUX.1 Schnell (Fast)", tier: "fast", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.003 }
    ],
    supportsTest: true
  },
  {
    slug: "stability",
    name: "Stability AI",
    category: "image",
    description: "Stable Image Ultra, Core, and SD 3.5 image generation.",
    envVarName: "STABILITY_API_KEY",
    docsUrl: "https://platform.stability.ai/docs/api-reference",
    defaultModel: "stable-image-core",
    models: [
      { id: "stable-image-ultra", label: "Stable Image Ultra", tier: "flagship", costPer1kInputUsd: 0.08, costPer1kOutputUsd: 0.08 },
      { id: "stable-image-core", label: "Stable Image Core", tier: "balanced", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0.03 },
      { id: "sd3.5-large", label: "SD 3.5 Large", tier: "flagship", costPer1kInputUsd: 0.065, costPer1kOutputUsd: 0.065 },
      { id: "sd3.5-medium", label: "SD 3.5 Medium", tier: "fast", costPer1kInputUsd: 0.035, costPer1kOutputUsd: 0.035 }
    ],
    supportsTest: true
  },
  {
    slug: "replicate",
    name: "Replicate",
    category: "image",
    description: "FLUX.2, FLUX 1.1 Pro, Ideogram, and SDXL image generation on Replicate.",
    envVarName: "REPLICATE_API_TOKEN",
    docsUrl: "https://replicate.com/docs",
    defaultModel: "black-forest-labs/flux-1.1-pro",
    models: [
      { id: "black-forest-labs/flux-1.1-pro", label: "FLUX 1.1 Pro (Replicate)", tier: "flagship", costPer1kInputUsd: 0.04, costPer1kOutputUsd: 0.04 },
      { id: "black-forest-labs/flux-schnell", label: "FLUX Schnell (Fast)", tier: "fast", costPer1kInputUsd: 0.003, costPer1kOutputUsd: 0.003 },
      { id: "ideogram-ai/ideogram-v2", label: "Ideogram v2 (Text Thumbnails)", tier: "flagship", costPer1kInputUsd: 0.08, costPer1kOutputUsd: 0.08 },
      { id: "stability-ai/sdxl", label: "SDXL", tier: "balanced", costPer1kInputUsd: 0.01, costPer1kOutputUsd: 0.01 }
    ],
    supportsTest: true
  },

  // --- VOICE GENERATION ---
  {
    slug: "openai_tts",
    name: "OpenAI Audio TTS",
    category: "voice",
    description: "GPT-4o Mini TTS, TTS-1 HD, and TTS-1 narration.",
    envVarName: "OPENAI_API_KEY",
    docsUrl: "https://platform.openai.com/docs/guides/text-to-speech",
    defaultModel: "gpt-4o-mini-tts",
    models: [
      { id: "gpt-4o-mini-tts", label: "GPT-4o Mini TTS (Latest Steerable)", tier: "balanced", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0 },
      { id: "tts-1-hd", label: "OpenAI TTS-1 HD", tier: "flagship", costPer1kInputUsd: 0.03, costPer1kOutputUsd: 0 },
      { id: "tts-1", label: "OpenAI TTS-1 (Fast)", tier: "fast", costPer1kInputUsd: 0.015, costPer1kOutputUsd: 0 }
    ],
    supportsTest: true
  },
  {
    slug: "elevenlabs",
    name: "ElevenLabs",
    category: "voice",
    description: "Eleven v3, Multilingual v2, Turbo v2.5, and Flash v2.5 voice actors.",
    envVarName: "ELEVENLABS_API_KEY",
    docsUrl: "https://elevenlabs.io/docs/api-reference",
    defaultModel: "eleven-v3",
    models: [
      { id: "eleven-v3", label: "Eleven v3 (Expressive Dialogue)", tier: "flagship", costPer1kInputUsd: 0.1, costPer1kOutputUsd: 0 },
      { id: "eleven_multilingual_v2", label: "Eleven Multilingual v2", tier: "flagship", costPer1kInputUsd: 0.1, costPer1kOutputUsd: 0 },
      { id: "eleven_flash_v2_5", label: "Eleven Flash v2.5 (Low Latency)", tier: "fast", costPer1kInputUsd: 0.05, costPer1kOutputUsd: 0 },
      { id: "eleven_turbo_v2_5", label: "Eleven Turbo v2.5", tier: "balanced", costPer1kInputUsd: 0.05, costPer1kOutputUsd: 0 },
      { id: "eleven_monolingual_v1", label: "Eleven English v1", tier: "balanced", costPer1kInputUsd: 0.1, costPer1kOutputUsd: 0 }
    ],
    supportsTest: true
  },
  {
    slug: "google_tts",
    name: "Google Cloud Text-to-Speech",
    category: "voice",
    description: "Studio, Neural2, and WaveNet voices with English, Urdu, and Hindi support.",
    envVarName: "GOOGLE_CLOUD_TTS_API_KEY",
    docsUrl: "https://cloud.google.com/text-to-speech/docs",
    defaultModel: "en-US-Studio-O",
    models: [
      { id: "en-US-Studio-O", label: "English US Studio-O (Latest)", tier: "flagship", costPer1kInputUsd: 0.16, costPer1kOutputUsd: 0 },
      { id: "en-US-Neural2-D", label: "English US Neural2-D", tier: "balanced", costPer1kInputUsd: 0.016, costPer1kOutputUsd: 0 },
      { id: "ur-IN-Wavenet-A", label: "Urdu / Hindi WaveNet-A", tier: "balanced", costPer1kInputUsd: 0.016, costPer1kOutputUsd: 0 },
      { id: "hi-IN-Neural2-B", label: "Hindi Neural2-B", tier: "balanced", costPer1kInputUsd: 0.016, costPer1kOutputUsd: 0 },
      { id: "en-GB-Neural2-B", label: "English UK Neural2-B", tier: "balanced", costPer1kInputUsd: 0.016, costPer1kOutputUsd: 0 }
    ],
    supportsTest: true
  },

  // --- RESEARCH & WEB DATA ---
  {
    slug: "youtube_data",
    name: "YouTube Data API v3",
    category: "research",
    description: "Public channel metadata, video lists, and public engagement stats.",
    envVarName: "YOUTUBE_API_KEY",
    docsUrl: "https://developers.google.com/youtube/v3",
    defaultModel: "youtube-v3",
    models: [{ id: "youtube-v3", label: "YouTube Data v3", tier: "balanced", costPer1kInputUsd: 0, costPer1kOutputUsd: 0 }],
    supportsTest: true
  },
  {
    slug: "tavily",
    name: "Tavily Search API",
    category: "research",
    description: "AI-native web search for grounded niche & topic research.",
    envVarName: "TAVILY_API_KEY",
    docsUrl: "https://docs.tavily.com",
    defaultModel: "tavily-search",
    models: [
      { id: "tavily-search", label: "Tavily Basic Search", tier: "fast", costPer1kInputUsd: 0.005, costPer1kOutputUsd: 0 },
      { id: "tavily-search-advanced", label: "Tavily Advanced Search", tier: "flagship", costPer1kInputUsd: 0.01, costPer1kOutputUsd: 0 }
    ],
    supportsTest: true
  },
  {
    slug: "firecrawl",
    name: "Firecrawl",
    category: "research",
    description: "Clean markdown web extraction for public reference articles.",
    envVarName: "FIRECRAWL_API_KEY",
    docsUrl: "https://docs.firecrawl.dev",
    defaultModel: "firecrawl-v1",
    models: [{ id: "firecrawl-v1", label: "Firecrawl v1", tier: "balanced", costPer1kInputUsd: 0.005, costPer1kOutputUsd: 0 }],
    supportsTest: true
  }
];

export const TASK_ROUTING_DEFAULTS: Record<
  AITaskType,
  { label: string; preferredTier: "fast" | "balanced" | "flagship"; description: string }
> = {
  simple_titles: {
    label: "Simple Titles",
    preferredTier: "fast",
    description: "Fast, inexpensive model for rapid title variations"
  },
  video_ideas: {
    label: "Video Ideas",
    preferredTier: "fast",
    description: "Fast reasoning model for niche-aligned video concepts"
  },
  competitor_analysis: {
    label: "Competitor Analysis",
    preferredTier: "balanced",
    description: "Research-capable model for pattern & gap synthesis"
  },
  long_scripts: {
    label: "Long Scripts",
    preferredTier: "flagship",
    description: "Strong writing model for cohesive long-form narration"
  },
  complex_strategy: {
    label: "Complex Strategy",
    preferredTier: "flagship",
    description: "Advanced reasoning model for channel positioning"
  },
  script_review: {
    label: "Script Review",
    preferredTier: "flagship",
    description: "High-quality writing model for retention & flow critiques"
  },
  thumbnail_prompts: {
    label: "Thumbnail Prompts",
    preferredTier: "balanced",
    description: "Creative visual-direction model for thumbnail briefs"
  },
  seo_metadata: {
    label: "SEO Metadata",
    preferredTier: "fast",
    description: "Fast model for descriptions, tags, and chapter markers"
  },
  image_generation: {
    label: "Image Generation",
    preferredTier: "balanced",
    description: "Configured image-generation provider"
  },
  voice_generation: {
    label: "Voice Generation",
    preferredTier: "balanced",
    description: "Configured text-to-speech provider"
  },
  general_assistant: {
    label: "Universal Assistant",
    preferredTier: "balanced",
    description: "Context-aware workspace assistant"
  }
};

export const SELECTION_MODE_LABELS: Record<ModelSelectionMode, string> = {
  auto: "Auto (Task-Routed)",
  cheapest: "Cheapest",
  fastest: "Fastest",
  best_quality: "Best Quality",
  custom: "Custom Model"
};

export function getProviderDefinition(slug: string): ProviderDefinition | undefined {
  return AI_PROVIDER_CATALOG.find((p) => p.slug === slug);
}
