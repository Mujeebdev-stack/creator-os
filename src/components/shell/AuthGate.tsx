"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Layers, ShieldCheck, KeyRound, Mail, ArrowRight } from "lucide-react";
import { useApp } from "@/components/providers/AppContext";
import { Button, Card, Input, Label, AlertBanner } from "@/components/ui/primitives";

export function AuthGate() {
  const { refreshSession, notify } = useApp();
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Sign in failed");
        notify("Signed in to CREATOR OS", "success");
        await refreshSession();
      } else if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, fullName, workspaceName })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Registration failed");
        notify("Workspace created", "success");
        await refreshSession();
      } else {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, newPassword: password || undefined })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Reset failed");
        setInfo(data.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication error");
    } finally {
      setSubmitting(false);
    }
  };

  const signInDemo = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "demo@creator-os.local",
          password: "CreatorOSDemo!2026"
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Demo sign in failed");
      notify("Signed into Demo Workspace (is_demo templates active)", "info");
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="grid w-full max-w-4xl gap-8 md:grid-cols-2 md:items-center">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B8A0FF]/30 bg-[#B8A0FF]/10 px-3 py-1 text-xs font-medium text-[#B8A0FF]">
            <Layers className="h-3.5 w-3.5" />
            CREATOR OS • Faceless YouTube Operating System
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Run your entire YouTube automation business in one workspace.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Niche research, competitor gaps, retention-engineered scripts, thumbnails, production planning,
            voiceovers, SEO, monetization, and multi-provider AI orchestration with zero fabricated metrics.
          </p>
          <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#73D7C1]" />
              Server-side encrypted API keys & workspace-isolated RBAC
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#B8A0FF]" />
              11+ Text AI providers, Image/TTS adapters & automatic fallback
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#73D7C1]" />
              Supabase PostgreSQL + Auth + RLS ready (with local persistence fallback)
            </div>
          </div>
        </div>

        <Card className="p-6">
          <div className="mb-5 flex gap-2 border-b border-[var(--border-color)] pb-3">
            {(["login", "register", "reset"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setError(null);
                  setInfo(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                  mode === tab
                    ? "bg-[#B8A0FF]/15 text-[#B8A0FF]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab === "login" ? "Sign In" : tab === "register" ? "Create Account" : "Reset Password"}
              </button>
            ))}
          </div>

          {error && <div className="mb-4"><AlertBanner tone="error" message={error} /></div>}
          {info && <div className="mb-4"><AlertBanner tone="success" message={info} /></div>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div>
                  <Label htmlFor="auth-name">Full Name</Label>
                  <Input
                    id="auth-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                  />
                </div>
                <div>
                  <Label htmlFor="auth-ws">Initial Workspace Name</Label>
                  <Input
                    id="auth-ws"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="Apex Media Channels"
                  />
                </div>
              </>
            )}

            <div>
              <Label htmlFor="auth-email">Email Address</Label>
              <Input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
              />
            </div>

            <div>
              <Label htmlFor="auth-pass">
                {mode === "reset" ? "New Password (optional for reset request)" : "Password"}
              </Label>
              <Input
                id="auth-pass"
                type="password"
                required={mode !== "reset"}
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <Button type="submit" loading={submitting} className="w-full">
              {mode === "login"
                ? "Sign In"
                : mode === "register"
                ? "Create Account & Workspace"
                : "Submit Reset"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          <div className="mt-5 border-t border-[var(--border-color)] pt-4 space-y-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={signInDemo}
              loading={submitting}
              className="w-full text-xs"
            >
              Launch Demo Studio Account (demo@creator-os.local)
            </Button>
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <Link href="/website" className="text-[#B8A0FF] hover:underline">
                View Product Website →
              </Link>
              <a href="/creator-os-website.html" className="text-[#73D7C1] hover:underline">
                Standalone HTML Site
              </a>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Google OAuth sign-in activates automatically when Supabase Auth or Google OAuth credentials are configured in <code className="text-[var(--accent-primary)]">.env.local</code>.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
