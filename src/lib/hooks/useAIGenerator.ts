"use client";

import { useState } from "react";
import { useApp } from "@/components/providers/AppContext";
import type { WorkflowRunRecord } from "@/lib/types";

export interface AIGenerateClientResult {
  ok: boolean;
  text?: string;
  structured?: Record<string, unknown> | null;
  provider?: string;
  model?: string;
  fallbackUsed?: boolean;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd?: number;
  imageUrl?: string;
  audioDataUrl?: string;
  durationSeconds?: number;
  run?: WorkflowRunRecord;
  errorCode?: string;
  errorMessage?: string;
}

export function useAIGenerator() {
  const { selectionMode, preferredProvider, preferredModel, notify, refreshSession, openBYOKDialog } =
    useApp();
  const [generating, setGenerating] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const runAI = async (
    mode: string,
    payload: Record<string, unknown>,
    options?: {
      channelId?: string | null;
      confirmedSpend?: boolean;
      allowFallbackWithConsent?: boolean;
    }
  ): Promise<AIGenerateClientResult | null> => {
    setGenerating(true);
    setLastError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          selectionMode,
          preferredProvider: preferredProvider || undefined,
          preferredModel: preferredModel || undefined,
          channelId: options?.channelId ?? null,
          confirmedSpend: options?.confirmedSpend ?? false,
          allowFallbackWithConsent: options?.allowFallbackWithConsent ?? false,
          payload
        })
      });
      const data = (await res.json()) as AIGenerateClientResult & { error?: string };

      if (res.status === 409 && data.errorCode === "CONFIRMATION_REQUIRED") {
        setGenerating(false);
        return await new Promise((resolve) => {
          openBYOKDialog({
            kind: "confirm_spend",
            title: "Spend Protection Confirmation",
            message: String(data.errorMessage || "Confirm estimated AI spend before running."),
            confirmLabel: "Approve Spend & Run",
            onConfirm: async () => resolve(await runAI(mode, payload, { ...options, confirmedSpend: true })),
            onCancel: () => resolve(null)
          });
        });
      }

      if (res.status === 409 && data.errorCode === "FALLBACK_CONSENT_REQUIRED") {
        setGenerating(false);
        return await new Promise((resolve) => {
          openBYOKDialog({
            kind: "confirm_fallback",
            title: "Primary AI Provider Failed — Switch Provider?",
            message: String(data.errorMessage || "Allow switching to your backup BYOK provider?"),
            confirmLabel: "Switch to Backup Provider",
            onConfirm: async () =>
              resolve(await runAI(mode, payload, { ...options, allowFallbackWithConsent: true })),
            onCancel: () => resolve(null)
          });
        });
      }

      if (!res.ok || !data.ok) {
        if (
          data.errorCode === "NO_PROVIDER_CONFIGURED" ||
          data.errorCode === "NO_IMAGE_PROVIDER" ||
          data.errorCode === "NO_VOICE_PROVIDER"
        ) {
          openBYOKDialog({
            kind: "connect_provider",
            title: "Connect a BYOK AI Provider",
            message:
              data.errorMessage ||
              "CREATOR OS uses Bring Your Own Key (BYOK). Add your API key in AI Studio to enable AI generation while keeping all manual tools available."
          });
        } else {
          const msg = data.errorMessage || data.error || "AI operation failed";
          setLastError(msg);
          notify(msg, "error");
        }
        return null;
      }

      await refreshSession();
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      setLastError(msg);
      notify(msg, "error");
      return null;
    } finally {
      setGenerating(false);
    }
  };

  return { runAI, generating, lastError, setLastError };
}
