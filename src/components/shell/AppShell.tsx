"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  FileText,
  Image as ImageIcon,
  Clapperboard,
  Mic,
  TrendingUp,
  DollarSign,
  Workflow,
  Cpu,
  FolderOpen,
  Settings,
  Shield,
  Search,
  Bell,
  Sun,
  Moon,
  Sparkles,
  LogOut,
  Menu,
  X,
  Plus,
  ChevronRight,
  Briefcase
} from "lucide-react";
import { useApp } from "@/components/providers/AppContext";
import { AuthGate } from "@/components/shell/AuthGate";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { UniversalAssistant } from "@/components/shell/UniversalAssistant";
import { Badge, Button, Input, Modal, Label, Select } from "@/components/ui/primitives";
import { AI_PROVIDER_CATALOG } from "@/lib/ai/catalog";
import { cn } from "@/lib/utils";
import type { ModelSelectionMode } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients & Approvals", icon: Briefcase },
  { href: "/strategy", label: "Channel Strategy", icon: Compass },
  { href: "/scripts", label: "Scripts", icon: FileText },
  { href: "/thumbnails", label: "Thumbnails", icon: ImageIcon },
  { href: "/production", label: "Video Production", icon: Clapperboard },
  { href: "/voiceovers", label: "Voiceovers", icon: Mic },
  { href: "/growth", label: "Growth", icon: TrendingUp },
  { href: "/monetization", label: "Monetization", icon: DollarSign },
  { href: "/automation", label: "Automation", icon: Workflow },
  { href: "/ai-studio", label: "AI Studio", icon: Cpu },
  { href: "/assets", label: "Assets Library", icon: FolderOpen },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({
  title,
  description,
  actions,
  children
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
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
    setCommandOpen,
    assistantOpen,
    setAssistantOpen,
    switchWorkspace,
    refreshSession,
    notify
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [newWsType, setNewWsType] = useState<"creator" | "agency">("creator");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] text-xs text-[var(--text-secondary)]">
        Loading CREATOR OS workspace...
      </div>
    );
  }

  if (!authenticated) {
    return <AuthGate />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newWsName, workspace_type: newWsType })
    });
    if (res.ok) {
      setNewWsName("");
      setCreateWsOpen(false);
      await refreshSession();
      notify("New workspace created", "success");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshSession();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--border-color)] p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-[#B8A0FF] to-[#73D7C1] text-xs font-bold text-[#0B0D12]">
              CO
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              CREATOR OS
            </span>
          </Link>
          {activeWorkspace?.is_demo && <Badge variant="demo">DEMO</Badge>}
        </div>

        <div className="flex items-center gap-1.5">
          <Select
            aria-label="Workspace Switcher"
            value={activeWorkspace?.id || ""}
            onChange={(e) => switchWorkspace(e.target.value)}
            className="h-8 text-xs"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} ({ws.role})
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCreateWsOpen(true)}
            title="New workspace"
            className="h-8 px-2"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-[#B8A0FF]/14 text-[#B8A0FF] border border-[#B8A0FF]/25"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user?.is_super_admin && (
          <Link
            href="/admin"
            onClick={() => setMobileNavOpen(false)}
            className={cn(
              "mt-2 flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-[#73D7C1]/15 text-[#73D7C1] border border-[#73D7C1]/30"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
            )}
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span>Admin Panel</span>
          </Link>
        )}
      </nav>

      <div className="border-t border-[var(--border-color)] p-3 text-xs">
        <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
          <span>AI Credits</span>
          <span className="font-mono text-[var(--text-primary)]">
            {Math.max(0, credits.total_credits - credits.used_credits)} / {credits.total_credits}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
          <div
            className="h-full bg-gradient-to-r from-[#B8A0FF] to-[#73D7C1]"
            style={{
              width: `${Math.min(
                100,
                credits.total_credits > 0 ? (credits.used_credits / credits.total_credits) * 100 : 0
              )}%`
            }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded p-1 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/90 px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-md border border-[var(--border-color)] p-1.5 text-[var(--text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-8 w-48 items-center justify-between rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 text-xs text-[var(--text-secondary)] hover:border-[#B8A0FF]/40 sm:w-64"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                Global search...
              </span>
              <kbd className="hidden rounded border border-[var(--border-color)] px-1 text-[10px] sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Select
              aria-label="AI Routing Mode"
              value={selectionMode}
              onChange={(e) => setSelectionMode(e.target.value as ModelSelectionMode)}
              className="hidden h-8 w-36 text-xs md:block"
            >
              <option value="auto">AI: Auto Route</option>
              <option value="cheapest">AI: Cheapest</option>
              <option value="fastest">AI: Fastest</option>
              <option value="best_quality">AI: Best Quality</option>
              <option value="custom">AI: Custom</option>
            </Select>

            <Select
              aria-label="AI Model Selector"
              value={preferredProvider && preferredModel ? `${preferredProvider}::${preferredModel}` : ""}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  setPreferredProvider("");
                  setPreferredModel("");
                  return;
                }
                const [prov, mod] = val.split("::");
                setPreferredProvider(prov);
                setPreferredModel(mod);
                setSelectionMode("custom");
              }}
              className="hidden h-8 w-48 text-xs xl:block"
            >
              <option value="">Model: Auto / Provider Default</option>
              {AI_PROVIDER_CATALOG.filter((p) => p.category === "text").map((prov) => (
                <optgroup key={prov.slug} label={prov.name}>
                  {prov.models.map((m) => (
                    <option key={`${prov.slug}::${m.id}`} value={`${prov.slug}::${m.id}`}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>

            <Button
              size="sm"
              variant={assistantOpen ? "primary" : "outline"}
              onClick={() => setAssistantOpen(!assistantOpen)}
              className="h-8 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Assistant</span>
            </Button>

            <div className="relative">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative h-8 px-2"
                aria-label="Notifications"
              >
                <Bell className="h-3.5 w-3.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B8A0FF] text-[9px] font-bold text-[#0B0D12]">
                    {unreadCount}
                  </span>
                )}
              </Button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-3 shadow-elevated">
                  <p className="mb-2 text-xs font-semibold">Notifications</p>
                  <div className="max-h-60 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">All caught up.</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2 text-xs"
                        >
                          <p className="font-medium">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="h-8 px-2"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={handleLogout}
              title={`Signed in as ${user?.email}`}
              className="h-8 px-2 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </header>

        {/* Main Workspace Header + Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
          <div className="mb-5 flex flex-col gap-3 border-b border-[var(--border-color)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <span>{activeWorkspace?.name}</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-[var(--accent-primary)]">{title}</span>
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                {title}
              </h1>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{description}</p>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>

          {children}
        </main>
      </div>

      <CommandPalette />
      <UniversalAssistant />

      <Modal
        open={createWsOpen}
        onClose={() => setCreateWsOpen(false)}
        title="Create Workspace"
        description="Separate personal channels, teams, or client agency operations."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <Label htmlFor="ws-name">Workspace Name</Label>
            <Input
              id="ws-name"
              required
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="Client A — History Channels"
            />
          </div>
          <div>
            <Label htmlFor="ws-type">Workspace Type</Label>
            <Select
              id="ws-type"
              value={newWsType}
              onChange={(e) => setNewWsType(e.target.value as "creator" | "agency")}
            >
              <option value="creator">Creator Workspace (Personal Channels)</option>
              <option value="agency">Agency Workspace (Clients & Team)</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateWsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Workspace</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
