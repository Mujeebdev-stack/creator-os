# CREATOR OS — AI-Powered Faceless YouTube SaaS Platform

**CREATOR OS** is an end-to-end operating system for building, managing, growing, and monetizing multiple faceless YouTube channels—designed for solo creators, YouTube automation agencies, and multi-channel teams.

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You can register a new account or click **Launch Demo Studio Account** (`demo@creator-os.local`) to explore starter templates (explicitly labeled `DEMO`).

## Feature Implementation Checklist

- **Authentication & Workspaces**: Email/password registration & sign-in, password reset flow, user profile, multi-workspace creation & switching, team invitations, RBAC (`owner`, `admin`, `editor`, `viewer`), and Google OAuth scaffold.
- **Main Dashboard**: Real workspace KPIs, 8 quick actions, Recharts production snapshot, connected YouTube performance panel (zero fabricated metrics), upcoming schedule, active workflows, and unified activity timeline.
- **Channel Strategy (`/strategy`)**: Niche/sub-niche/micro-niche discovery, public YouTube competitor research, positioning builder, 9 monetization models, ethical audience psychology, 10 viral frameworks, and video idea generator.
- **Script Writing (`/scripts`)**: 8-category hook library with 4-axis scoring, 9 story structures, 8 CTA frameworks, ethical transcript mining, rich autosave editor, version history snapshots, inline AI rewrites, and TXT/DOCX/PDF export.
- **Thumbnail Studio (`/thumbnails`)**: Psychology checklist, text formulas, 9 style presets, A/B variation concepts, external image provider integration, interactive 1280×720 PNG Canvas compositor, and heuristic CTR critique.
- **Video Production (`/production`)**: Scene-by-scene B-roll planner, editing templates, and motion graphics library.
- **Voiceover Studio (`/voiceovers`)**: OpenAI TTS, ElevenLabs, and Google Cloud TTS adapters, multi-language support (English, Urdu, Roman Urdu, Hindi), speed/pause controls, free local browser audition, MP3/WAV export, and cost tracking.
- **Growth & YouTube SEO (`/growth`)**: Titles, descriptions, primary/secondary keywords, chapters, pinned comments, publishing calendar with checklists, Google OAuth 2.0, and YouTube Analytics API sync + CSV export.
- **Monetization Center (`/monetization`)**: Sponsorship CRM, affiliate campaigns with disclosures, AdSense milestones, digital products, email funnels, and community offers.
- **Automation Center (`/automation`)**: 9-stage drag-and-drop Kanban pipeline, searchable prompt library with `{{variables}}`, SOP checklist builder, freelancer & task board, and 10-agent orchestration workflows with human approval gates.
- **AI Studio (`/ai-studio`)**: Multi-provider AI Gateway (11 text + 5 image + 3 voice + 3 research providers), AES-256-GCM server-side key vault, task routing, automatic fallback, monthly spend limits, and usage/error logs.
- **Assets Library (`/assets`)**: Searchable, tagged, folder-organized media & brand assets with license attribution.
- **Settings & Admin (`/settings`, `/admin`)**: Configurable USD/PKR subscription plans, Pakistan-friendly & Stripe billing adapters, feature flags, credit adjustments, API error logs, and audit logs.

See [docs/SETUP_AND_DEPLOYMENT.md](docs/SETUP_AND_DEPLOYMENT.md) for full Supabase migration, YouTube OAuth, and Vercel/Netlify deployment instructions.
