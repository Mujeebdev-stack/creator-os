"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, X, Send, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/providers/AppContext";
import { Button, Textarea } from "@/components/ui/primitives";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  meta?: string;
}

export function UniversalAssistant() {
  const {
    assistantOpen,
    setAssistantOpen,
    projectContextHint,
    selectionMode,
    preferredProvider,
    preferredModel,
    activeWorkspace
  } = useApp();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask me to brainstorm angles, refine hooks, review positioning, or plan next production steps. I will never publish or alter saved projects without your explicit confirmation."
    }
  ]);

  if (!assistantOpen) return null;

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "assistant_chat",
          selectionMode,
          preferredProvider: preferredProvider || undefined,
          preferredModel: preferredModel || undefined,
          payload: {
            message: trimmed,
            context: {
              workspace: activeWorkspace?.name,
              currentModule: projectContextHint
            }
          }
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: data.errorMessage || data.error || "Unable to complete request. Check AI Studio provider settings."
          }
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: data.text,
            meta: `${data.provider} • ${data.model}${data.fallbackUsed ? " (fallback)" : ""}`
          }
        ]);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="fixed bottom-4 right-4 z-40 flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] shadow-elevated">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">Creator OS Assistant</p>
            <p className="text-[10px] text-[var(--text-secondary)]">Context: {projectContextHint}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAssistantOpen(false)}
          className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 border-b border-[var(--border-color)] bg-[#B8A0FF]/8 px-3 py-1.5 text-[10px] text-[var(--text-secondary)]">
        <ShieldAlert className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
        <span>Read-only guidance. Configure keys in <Link href="/ai-studio" className="underline text-[var(--accent-primary)]">AI Studio</Link>.</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
              m.role === "user"
                ? "ml-6 bg-[#B8A0FF]/15 text-[var(--text-primary)] border border-[#B8A0FF]/25"
                : "mr-4 bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-color)]"
            }`}
          >
            <div className="whitespace-pre-wrap">{m.text}</div>
            {m.meta && <div className="mt-1 text-[10px] text-[var(--text-secondary)]">{m.meta}</div>}
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--border-color)] p-2.5">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask about your current channel or script..."
            className="min-h-[42px] max-h-24 resize-none text-xs"
          />
          <Button size="sm" onClick={sendMessage} loading={sending} className="self-end">
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
