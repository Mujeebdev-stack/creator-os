"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, ShieldAlert, X } from "lucide-react";
import type { ModelSelectionMode, NotificationRecord, WorkspaceRecord, WorkspaceRole } from "@/lib/types";

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  is_super_admin: boolean;
  timezone: string;
  preferred_theme: "dark" | "light";
}

interface ToastItem {
  id: string;
  title: string;
  tone: "success" | "error" | "info";
}

export interface BYOKDialogRequest {
  kind: "connect_provider" | "confirm_spend" | "confirm_fallback";
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface AppContextValue {
  loading: boolean;
  authenticated: boolean;
  user: SessionUser | null;
  workspaces: Array<WorkspaceRecord & { role: WorkspaceRole }>;
  activeWorkspace: (WorkspaceRecord & { role: WorkspaceRole }) | null;
  theme: "dark" | "light";
  setTheme: (theme: "dark" | "light") => void;
  selectionMode: ModelSelectionMode;
  setSelectionMode: (mode: ModelSelectionMode) => void;
  preferredProvider: string;
  setPreferredProvider: (slug: string) => void;
  preferredModel: string;
  setPreferredModel: (modelId: string) => void;
  credits: { total_credits: number; used_credits: number };
  notifications: NotificationRecord[];
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  projectContextHint: string;
  setProjectContextHint: (hint: string) => void;
  refreshSession: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  notify: (title: string, tone?: "success" | "error" | "info") => void;
  openBYOKDialog: (dialog: BYOKDialogRequest) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [workspaces, setWorkspaces] = useState<Array<WorkspaceRecord & { role: WorkspaceRole }>>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<(WorkspaceRecord & { role: WorkspaceRole }) | null>(null);
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [selectionMode, setSelectionMode] = useState<ModelSelectionMode>("auto");
  const [preferredProvider, setPreferredProvider] = useState<string>("");
  const [preferredModel, setPreferredModel] = useState<string>("");
  const [credits, setCredits] = useState({ total_credits: 25000, used_credits: 0 });
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [projectContextHint, setProjectContextHint] = useState("Workspace Dashboard");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [byokDialog, setByokDialog] = useState<BYOKDialogRequest | null>(null);

  const notify = useCallback((title: string, tone: "success" | "error" | "info" = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const openBYOKDialog = useCallback((dialog: BYOKDialogRequest) => {
    setByokDialog(dialog);
  }, []);

  const setTheme = useCallback((next: "dark" | "light") => {
    setThemeState(next);
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(next);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setUser(data.user || null);
      setWorkspaces(data.workspaces || []);
      setActiveWorkspace(data.activeWorkspace || null);
      if (data.user?.preferred_theme) {
        setTheme(data.user.preferred_theme);
      }
      if (data.authenticated && data.activeWorkspace) {
        const [usageRes, notifRes] = await Promise.all([
          fetch("/api/ai/usage", { cache: "no-store" }),
          fetch("/api/workspace-data/notifications", { cache: "no-store" })
        ]);
        if (usageRes.ok) {
          const u = await usageRes.json();
          if (u.credits) setCredits(u.credits);
        }
        if (notifRes.ok) {
          const n = await notifRes.json();
          setNotifications(n.items || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const switchWorkspace = useCallback(
    async (workspaceId: string) => {
      const res = await fetch("/api/workspaces", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch", workspaceId })
      });
      if (res.ok) {
        await refreshSession();
        notify("Workspace switched", "success");
      }
    },
    [notify, refreshSession]
  );

  const closeByokDialog = () => {
    byokDialog?.onCancel?.();
    setByokDialog(null);
  };

  return (
    <AppContext.Provider
      value={{
        loading,
        authenticated,
        user,
        workspaces,
        activeWorkspace,
        theme,
        setTheme,
        selectionMode,
        setSelectionMode,
        preferredProvider,
        setPreferredProvider,
        preferredModel,
        setPreferredModel,
        credits,
        notifications,
        commandOpen,
        setCommandOpen,
        assistantOpen,
        setAssistantOpen,
        projectContextHint,
        setProjectContextHint,
        refreshSession,
        switchWorkspace,
        notify,
        openBYOKDialog
      }}
    >
      {children}

      {/* BYOK Connect Provider & Explicit Consent Modal */}
      {byokDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-elevated">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {byokDialog.kind === "connect_provider" ? (
                  <KeyRound className="h-4 w-4 text-[#B8A0FF]" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                )}
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{byokDialog.title}</h3>
              </div>
              <button
                type="button"
                onClick={closeByokDialog}
                className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{byokDialog.message}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeByokDialog}
                className="rounded-md border border-[var(--border-color)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              {byokDialog.kind === "connect_provider" ? (
                <Link
                  href="/ai-studio"
                  onClick={() => setByokDialog(null)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#B8A0FF] px-3.5 py-1.5 text-xs font-semibold text-[#0B0D12] hover:opacity-90"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Connect AI Provider
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const cb = byokDialog.onConfirm;
                    setByokDialog(null);
                    cb?.();
                  }}
                  className="rounded-md bg-[#73D7C1] px-3.5 py-1.5 text-xs font-semibold text-[#0B0D12] hover:opacity-90"
                >
                  {byokDialog.confirmLabel || "Confirm & Proceed"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-2.5 text-xs font-medium shadow-elevated ${
              t.tone === "error"
                ? "border-rose-500/40 bg-[#23141A] text-rose-200"
                : t.tone === "success"
                ? "border-[#73D7C1]/40 bg-[#122220] text-[#73D7C1]"
                : "border-[#B8A0FF]/40 bg-[var(--bg-card)] text-[var(--text-primary)]"
            }`}
          >
            {t.title}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
