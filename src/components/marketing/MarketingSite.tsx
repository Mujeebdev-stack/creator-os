"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Mic,
  ShieldCheck,
  TrendingUp,
  Tv,
  Workflow
} from "lucide-react";
import { DEFAULT_SUBSCRIPTION_PLANS } from "@/lib/db/seed";

const WORKFLOW_PILLARS = [
  { icon: TrendingUp, title: "Niche & Competitor Intelligence", desc: "Sub-niche discovery, public YouTube Data API v3 competitor patterns, and honest estimates with zero fabricated CPM/RPM." },
  { icon: FileText, title: "Retention Script Studio", desc: "8 hook categories, 9 story structures, transcript structural mining, autosave editor, version history, and DOCX/PDF export." },
  { icon: ImageIcon, title: "Thumbnail Studio (1280×720)", desc: "9 style presets, A/B concepts, external image generation adapters, live HTML5 Canvas compositor, and heuristic CTR critique." },
  { icon: Mic, title: "Production & Voiceover Studio", desc: "Scene-by-scene B-roll plans, editing templates, OpenAI/ElevenLabs/Google TTS, and free browser speech audition." },
  { icon: Workflow, title: "9-Stage Agency Pipeline", desc: "Drag-and-drop Kanban, prompt library with dynamic variables, SOP checklists, freelancer tasks, and multi-agent approval chains." },
  { icon: KeyRound, title: "BYOK Multi-Provider AI Gateway", desc: "Bring Your Own Key across 22+ text, image, voice, and research adapters with AES-256-GCM encryption and zero silent switching." }
];

const FAQS = [
  {
    q: "How does BYOK (Bring Your Own Key) work?",
    a: "You connect your own API keys (Gemini, OpenAI, Claude, DeepSeek, Groq, ElevenLabs, etc.) in AI Studio. Keys are encrypted at rest with AES-256-GCM on the server, never exposed to browser JavaScript, and never switched silently without your consent."
  },
  {
    q: "Can agencies manage multiple clients and approval workflows?",
    a: "Yes. Agency Workspaces include dedicated Client records, channel-to-client mapping, 5-tier RBAC (Owner, Admin, Manager, Editor, Viewer), approval queues, threaded review comments, and downloadable client reports."
  },
  {
    q: "Does CREATOR OS work if I haven't added an AI key yet?",
    a: "Yes. Every manual workflow—channels, strategy docs, script editing & export, 1280×720 thumbnail compositing, Kanban pipeline, SOPs, clients, and calendars—works without any AI key."
  }
];

export function MarketingSite() {
  const [wsMode, setWsMode] = useState<"creator" | "agency">("creator");
  const [currency, setCurrency] = useState<"USD" | "PKR">("USD");

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F7FA]">
      <header className="sticky top-0 z-40 border-b border-[#272E3A] bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/website" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-[#B8A0FF] to-[#73D7C1] text-xs font-bold text-[#0B0D12]">
              CO
            </div>
            <span className="text-sm font-semibold tracking-tight">CREATOR OS</span>
          </Link>
          <nav className="hidden items-center gap-6 text-xs text-[#929BAA] md:flex">
            <a href="#workflow" className="hover:text-[#F5F7FA]">Workflow</a>
            <a href="#workspaces" className="hover:text-[#F5F7FA]">Creator vs Agency</a>
            <a href="#byok" className="hover:text-[#F5F7FA]">BYOK AI Gateway</a>
            <a href="#pricing" className="hover:text-[#F5F7FA]">Pricing</a>
            <a href="#faq" className="hover:text-[#F5F7FA]">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#B8A0FF] px-3.5 py-2 text-xs font-semibold text-[#0B0D12] hover:opacity-90"
            >
              Launch App <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center md:pt-24">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[#B8A0FF]/30 bg-[#B8A0FF]/10 px-3.5 py-1 text-xs font-medium text-[#B8A0FF]">
            <Layers className="h-3.5 w-3.5" />
            BYOK Multi-Tenant YouTube Automation SaaS
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            One Operating System for Faceless YouTube Creators &amp; Agencies.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#929BAA] sm:text-base">
            From niche research and retention-engineered scripts to 1280×720 thumbnails, voiceovers,
            YouTube SEO, client approvals, and BYOK multi-model AI orchestration—with zero fabricated metrics.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md bg-[#B8A0FF] px-5 py-2.5 text-sm font-semibold text-[#0B0D12] hover:opacity-90"
            >
              Open CREATOR OS Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="/creator-os-website.html"
              className="inline-flex items-center gap-2 rounded-md border border-[#272E3A] bg-[#171C26] px-5 py-2.5 text-sm font-medium text-[#F5F7FA] hover:border-[#73D7C1]/50"
            >
              View Standalone HTML Site
            </a>
          </div>
        </section>

        {/* Workflow Grid */}
        <section id="workflow" className="border-t border-[#272E3A] bg-[#11151D] py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#73D7C1]">
                End-to-End Pipeline
              </p>
              <h2 className="mt-1 text-2xl font-semibold">
                Every stage from niche discovery to monetization in one place.
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {WORKFLOW_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-[#272E3A] bg-[#171C26] p-5"
                  >
                    <Icon className="mb-3 h-5 w-5 text-[#B8A0FF]" />
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#929BAA]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Creator vs Agency Workspaces */}
        <section id="workspaces" className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B8A0FF]">
                Multi-Tenant Workspaces
              </p>
              <h2 className="mt-1 text-2xl font-semibold">Built for Solo Creators &amp; Full-Service Agencies</h2>
            </div>
            <div className="flex rounded-lg border border-[#272E3A] bg-[#11151D] p-1 text-xs">
              <button
                type="button"
                onClick={() => setWsMode("creator")}
                className={`rounded-md px-3.5 py-1.5 font-medium ${
                  wsMode === "creator" ? "bg-[#171C26] text-[#F5F7FA]" : "text-[#929BAA]"
                }`}
              >
                Creator Workspace
              </button>
              <button
                type="button"
                onClick={() => setWsMode("agency")}
                className={`rounded-md px-3.5 py-1.5 font-medium ${
                  wsMode === "agency" ? "bg-[#171C26] text-[#F5F7FA]" : "text-[#929BAA]"
                }`}
              >
                Agency Workspace
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#272E3A] bg-[#171C26] p-6">
            {wsMode === "creator" ? (
              <div className="grid gap-6 md:grid-cols-2 md:items-center">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#73D7C1]">
                    <Tv className="h-4 w-4" /> Creator Workspace
                  </div>
                  <h3 className="text-xl font-semibold">Launch and scale personal faceless channels fast.</h3>
                  <ul className="space-y-2 text-xs text-[#929BAA]">
                    {[
                      "Personal channel strategy, niche reports & competitor gaps",
                      "Autosave Script Studio with DOCX/PDF export & version snapshots",
                      "1280×720 Thumbnail Canvas + Voiceover Studio + Production Planner",
                      "Publishing calendar & authorized YouTube Analytics sync"
                    ].map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#73D7C1]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#272E3A] bg-[#0B0D12] p-5 text-xs space-y-2">
                  <p className="font-semibold text-[#B8A0FF]">Creator Flow</p>
                  <p className="text-[#929BAA]">
                    Niche Research → Video Ideas → Script &amp; Hooks → Thumbnail + Voiceover → SEO → Calendar
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 md:items-center">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B8A0FF]">
                    <Briefcase className="h-4 w-4" /> Agency Workspace
                  </div>
                  <h3 className="text-xl font-semibold">Operate client channels with roles, approvals &amp; reports.</h3>
                  <ul className="space-y-2 text-xs text-[#929BAA]">
                    {[
                      "Multiple clients with dedicated channels, projects & reporting notes",
                      "5-tier RBAC: Owner, Admin, Manager, Editor, Viewer",
                      "Deliverable approval queue with threaded review comments",
                      "Shared BYOK AI keys, SOP checklists, freelancer tasks & client report export"
                    ].map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B8A0FF]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[#272E3A] bg-[#0B0D12] p-5 text-xs space-y-2">
                  <p className="font-semibold text-[#73D7C1]">Agency Governance</p>
                  <p className="text-[#929BAA]">
                    Client Onboarding → Editor Drafting → Manager Approval Gate → Client Report Export
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* BYOK Gateway */}
        <section id="byok" className="border-y border-[#272E3A] bg-[#11151D] py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid gap-8 md:grid-cols-2 md:items-center">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#73D7C1]">
                  <Cpu className="h-4 w-4" /> Provider-Independent AI Gateway
                </div>
                <h2 className="text-2xl font-semibold">Your keys, your models, zero lock-in.</h2>
                <p className="text-xs leading-relaxed text-[#929BAA]">
                  Connect Gemini, OpenAI, Anthropic Claude, DeepSeek, Groq, Mistral, OpenRouter, Together AI,
                  Fireworks, Cohere, FLUX, ElevenLabs, and YouTube Data API v3. Credentials are encrypted with
                  AES-256-GCM server-side, validated via live test requests, and never switched silently without your consent.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  "Google Gemini",
                  "OpenAI GPT-4o / TTS",
                  "Anthropic Claude",
                  "DeepSeek Reasoner",
                  "Groq LPU",
                  "ElevenLabs Voices",
                  "FLUX / Stability",
                  "YouTube Data API v3"
                ].map((name) => (
                  <div
                    key={name}
                    className="flex items-center gap-2 rounded-md border border-[#272E3A] bg-[#171C26] px-3 py-2.5"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#73D7C1]" />
                    <span>{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B8A0FF]">
                Configurable SaaS Plans
              </p>
              <h2 className="mt-1 text-2xl font-semibold">Transparent Tiers (USD &amp; PKR)</h2>
            </div>
            <div className="flex rounded-lg border border-[#272E3A] bg-[#11151D] p-1 text-xs">
              {(["USD", "PKR"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`rounded-md px-3 py-1 font-medium ${
                    currency === cur ? "bg-[#171C26] text-[#F5F7FA]" : "text-[#929BAA]"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {DEFAULT_SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.plan_code}
                className="flex flex-col justify-between rounded-lg border border-[#272E3A] bg-[#171C26] p-5"
              >
                <div>
                  <h3 className="text-sm font-semibold">{plan.display_name}</h3>
                  <p className="mt-2 text-2xl font-bold">
                    {currency === "USD"
                      ? `$${plan.monthly_price_usd}/mo`
                      : `PKR ${plan.monthly_price_pkr.toLocaleString()}/mo`}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-[#929BAA]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#73D7C1]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/"
                  className="mt-5 inline-flex items-center justify-center rounded-md border border-[#272E3A] bg-[#11151D] px-3 py-2 text-xs font-semibold hover:border-[#B8A0FF]/60"
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-[#272E3A] bg-[#11151D] py-14">
          <div className="mx-auto max-w-4xl px-4 space-y-4">
            <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
            {FAQS.map((f) => (
              <div key={f.q} className="rounded-lg border border-[#272E3A] bg-[#171C26] p-4">
                <h3 className="text-sm font-semibold">{f.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#929BAA]">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#272E3A] py-6 text-center text-xs text-[#929BAA]">
        CREATOR OS — BYOK Multi-Tenant YouTube Automation SaaS
      </footer>
    </div>
  );
}
