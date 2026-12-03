"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, Command } from "lucide-react";
import { useApp } from "@/components/providers/AppContext";

const QUICK_ROUTES = [
  { title: "Dashboard", href: "/", type: "Module" },
  { title: "Agency Clients, Approvals & Reporting", href: "/clients", type: "Module" },
  { title: "Channel Strategy & Niche Research", href: "/strategy", type: "Module" },
  { title: "Script Writing & Hook Library", href: "/scripts", type: "Module" },
  { title: "Thumbnail Studio", href: "/thumbnails", type: "Module" },
  { title: "Video Production Studio", href: "/production", type: "Module" },
  { title: "Voiceover Studio", href: "/voiceovers", type: "Module" },
  { title: "Growth, SEO, Calendar & Analytics", href: "/growth", type: "Module" },
  { title: "Monetization Center", href: "/monetization", type: "Module" },
  { title: "Automation, Pipeline, Prompts & SOPs", href: "/automation", type: "Module" },
  { title: "AI Studio & Multi-Model Gateway", href: "/ai-studio", type: "Module" },
  { title: "Assets Library", href: "/assets", type: "Module" },
  { title: "Settings, Team & Billing", href: "/settings", type: "Module" }
];

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ id: string; title: string; type: string; href: string }>>([]);

  useEffect(() => {
    if (!commandOpen) {
      setQuery("");
      setResults([]);
      return;
    }
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
        }
      } catch {
        // ignore transient search errors
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, commandOpen]);

  if (!commandOpen) return null;

  const filteredRoutes = QUICK_ROUTES.filter((r) =>
    r.title.toLowerCase().includes(query.toLowerCase())
  );

  const navigate = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-20 p-4 backdrop-blur-sm"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search channels, scripts, prompts, assets, or jump to module..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--border-color)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length > 0 && (
            <div className="mb-2">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Workspace Records
              </div>
              {results.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-secondary)]"
                >
                  <span className="font-medium text-[var(--text-primary)]">{item.title}</span>
                  <span className="text-[11px] text-[var(--accent-primary)]">{item.type}</span>
                </button>
              ))}
            </div>
          )}

          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Navigation
          </div>
          {filteredRoutes.map((route) => (
            <button
              key={route.href}
              type="button"
              onClick={() => navigate(route.href)}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-secondary)]"
            >
              <span className="flex items-center gap-2 text-[var(--text-primary)]">
                <Command className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                {route.title}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
