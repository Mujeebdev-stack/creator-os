# CREATOR OS — Setup, API Configuration & Deployment Guide

## 1. Architecture Overview

CREATOR OS is built with:
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts, `docx`, `jspdf`, Zod.
- **Backend**: Next.js Route Handlers (`src/app/api/*`), dual-mode persistence supporting **Supabase Cloud (PostgreSQL + Auth + RLS + Storage)** and an out-of-the-box **Local Persistent Store** (`.data/creator-os-db.json`) so the app runs immediately without external lock-in.

## 2. Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Key variables:
- `CREATOR_OS_ENCRYPTION_KEY`: 32+ character secret used to encrypt workspace AI API keys (`AES-256-GCM`) and sign HTTP-only session cookies.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Set all three to switch persistence to Supabase PostgreSQL + RLS.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `YOUTUBE_API_KEY`: Optional credentials for YouTube OAuth 2.0, Analytics API sync, and public channel lookup.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Optional Stripe billing keys.

## 3. Supabase Database & RLS Setup

1. Create a new Supabase project.
2. In the Supabase SQL Editor, run the three migration files in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_seed_demo.sql`
3. Verify that `ai_provider_secrets` and `youtube_connections` have restrictive `FALSE` client RLS policies so secrets are only ever read by server-side route handlers using `SUPABASE_SERVICE_ROLE_KEY`.

## 4. AI Gateway Setup (Multi-Provider)

Navigate to **AI Studio** (`/ai-studio`) inside the app:
- Supported Text Providers: Google Gemini, OpenAI, Anthropic Claude, DeepSeek, Groq, Mistral, OpenRouter, Together AI, Fireworks AI, Cohere, Manus.
- Supported Image Providers: OpenAI Image (`dall-e-3`/`gpt-image-1`), Gemini Imagen, FLUX (Together), Stability AI, Replicate.
- Supported Voice Providers: OpenAI Audio TTS, ElevenLabs, Google Cloud Text-to-Speech.
- Supported Research Providers: YouTube Data API v3, Tavily, Firecrawl.
- Keys are stored encrypted server-side and tested via `POST /api/ai/providers` (`action: "test"`).
- Automatic fallback tries enabled providers in ascending `priority_order` without double-charging failed attempts.

## 5. YouTube OAuth 2.0 Setup

1. Open Google Cloud Console → APIs & Services → Credentials.
2. Enable **YouTube Data API v3** and **YouTube Analytics API**.
3. Create an OAuth 2.0 Web Application Client with redirect URI:
   - Local: `http://localhost:3000/api/youtube/callback`
   - Production: `https://your-domain.com/api/youtube/callback`
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local` or your deployment dashboard.

## 6. Deployment (Vercel & Netlify)

### Vercel (Recommended)
1. Push repository to GitHub/GitLab.
2. Import into Vercel, set all required environment variables (`CREATOR_OS_ENCRYPTION_KEY`, Supabase keys, and any optional AI/YouTube keys).
3. Build command: `npm run build` | Output: `.next`.

### Netlify
1. Connect repository to Netlify using `@netlify/plugin-nextjs`.
2. Add the same environment variables in Netlify Site Settings.
3. Build command: `npm run build`.

## 7. Admin Setup & Testing

- The first registered user (or the seeded `demo@creator-os.local` account) receives `is_super_admin = true`.
- Access `/admin` to configure plan USD/PKR pricing, channel quotas, credit allocations, feature flags, and inspect API error & audit logs.
- Run automated tests and type checks:

```bash
npm run typecheck
npm test
npm run build
```
