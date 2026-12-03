import type {
  FeatureFlagRecord,
  HookRecord,
  PromptRecord,
  SopRecord,
  SubscriptionPlanRecord,
  WorkflowRecord
} from "@/lib/types";
import crypto from "crypto";

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlanRecord[] = [
  {
    id: "plan-free",
    plan_code: "free",
    display_name: "Free",
    monthly_price_usd: 0,
    monthly_price_pkr: 0,
    max_channels: 1,
    monthly_ai_credits: 100,
    features: [
      "1 channel workspace",
      "100 monthly AI credits",
      "Basic script editor",
      "Starter prompt library",
      "Manual project pipeline"
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "plan-creator",
    plan_code: "creator",
    display_name: "Creator",
    monthly_price_usd: 29,
    monthly_price_pkr: 8100,
    max_channels: 3,
    monthly_ai_credits: 1000,
    features: [
      "Up to 3 channels",
      "1,000 monthly AI credits",
      "Full Script Writer & version history",
      "Thumbnail Studio & CTR review",
      "Content calendar & SEO metadata"
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "plan-pro",
    plan_code: "pro",
    display_name: "Pro",
    monthly_price_usd: 79,
    monthly_price_pkr: 22000,
    max_channels: 10,
    monthly_ai_credits: 5000,
    features: [
      "Up to 10 channels",
      "5,000 monthly AI credits",
      "Multi-model AI Gateway & fallbacks",
      "Voiceover & Production Studio",
      "Automation workflows & agent chains"
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: "plan-agency",
    plan_code: "agency",
    display_name: "Agency",
    monthly_price_usd: 199,
    monthly_price_pkr: 55500,
    max_channels: 50,
    monthly_ai_credits: 25000,
    features: [
      "Up to 50 channels",
      "25,000 monthly AI credits",
      "Team roles (Owner, Admin, Editor, Viewer)",
      "Freelancer & SOP operations",
      "Client workspaces & custom limits"
    ],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

export const DEFAULT_FEATURE_FLAGS: FeatureFlagRecord[] = [
  {
    key: "multi_model_fallback",
    enabled: true,
    description: "Automatically fall back to the next configured AI provider on failure.",
    updated_at: new Date().toISOString()
  },
  {
    key: "spending_protection",
    enabled: true,
    description: "Require confirmation and enforce workspace monthly spend limits.",
    updated_at: new Date().toISOString()
  },
  {
    key: "youtube_oauth_upload",
    enabled: true,
    description: "Enable authorized YouTube Data API v3 upload and scheduling workflows.",
    updated_at: new Date().toISOString()
  },
  {
    key: "pakistan_billing_adapter",
    enabled: true,
    description: "Expose configurable Pakistan-friendly billing options alongside Stripe.",
    updated_at: new Date().toISOString()
  }
];

export const VIRAL_FRAMEWORKS = [
  {
    id: "fw-curiosity-gap",
    name: "Curiosity Gap",
    summary: "Highlight a surprising tension between what viewers assume and what actually happened.",
    structure: ["Counter-intuitive premise", "Stakes & context", "Progressive clues", "Payoff explanation"]
  },
  {
    id: "fw-unexpected-discovery",
    name: "Unexpected Discovery",
    summary: "Anchor the video around a specific document, archive, artifact, or experiment that changed consensus.",
    structure: ["Discovery moment", "Why it shouldn't exist", "Investigation", "Broader implication"]
  },
  {
    id: "fw-before-after",
    name: "Before and After",
    summary: "Contrast an initial baseline state with a dramatic transformation and unpack the mechanism.",
    structure: ["Baseline struggle", "Turning point", "Step-by-step shift", "Measured outcome"]
  },
  {
    id: "fw-mystery-reveal",
    name: "Mystery Reveal",
    summary: "Open an unanswered question in the first 15 seconds and resolve partial clues every 90 seconds.",
    structure: ["Unexplained event", "Competing theories", "Elimination", "Final reveal"]
  },
  {
    id: "fw-contrarian",
    name: "Contrarian Perspective",
    summary: "Challenge conventional wisdom using verifiable evidence and clear reasoning.",
    structure: ["Common belief", "Where it breaks down", "Evidence walk-through", "Better mental model"]
  },
  {
    id: "fw-transformation",
    name: "Transformation",
    summary: "Follow a chronological arc of adaptation, reinvention, or system overhaul.",
    structure: ["Starting constraint", "Catalyst", "Execution phases", "New equilibrium"]
  },
  {
    id: "fw-countdown",
    name: "Countdown",
    summary: "Rank items by escalating impact so the final entry delivers the strongest narrative payoff.",
    structure: ["Framing criteria", "Escalating entries", "Mid-list pattern interrupt", "Top entry deep dive"]
  },
  {
    id: "fw-documentary",
    name: "Documentary Storytelling",
    summary: "Narrative journalism style balancing human stakes, chronology, and visual immersion.",
    structure: ["Cold open", "Historical/contextual setup", "Rising tension", "Climax & aftermath"]
  },
  {
    id: "fw-educational",
    name: "Educational Storytelling",
    summary: "Teach a complex mechanism through concrete analogies and visual cause-and-effect.",
    structure: ["Relatable question", "Core mechanism", "Real-world example", "Actionable takeaway"]
  },
  {
    id: "fw-problem-solution",
    name: "Problem and Solution",
    summary: "Diagnose an urgent viewer pain point and walk through a repeatable solution.",
    structure: ["Pain point recognition", "Root cause", "Structured solution", "Next step CTA"]
  }
];

export const STORY_STRUCTURES = [
  { id: "three-act", name: "Three-Act Structure", beats: ["Setup & Hook (0-15%)", "Confrontation & Escalation (15-75%)", "Climax & Resolution (75-100%)"] },
  { id: "heros-journey", name: "Hero's Journey", beats: ["Ordinary World", "Call to Adventure", "Trials & Turning Point", "Return with Insight"] },
  { id: "problem-conflict-resolution", name: "Problem → Conflict → Resolution", beats: ["Core Problem", "Complicating Conflict", "Breakthrough & Resolution"] },
  { id: "mystery-investigation-reveal", name: "Mystery → Investigation → Reveal", beats: ["Central Mystery", "Clue-by-Clue Investigation", "Verified Reveal"] },
  { id: "documentary-format", name: "Documentary Format", beats: ["Cold Open", "Context & Stakes", "Chronological Chapters", "Reflection"] },
  { id: "listicle-format", name: "Listicle Format", beats: ["Premise & Criteria", "Numbered Points with Transitions", "Synthesis"] },
  { id: "explainer-format", name: "Explainer Format", beats: ["Why It Matters", "How It Works", "Common Misconceptions", "Summary"] },
  { id: "case-study", name: "Case Study", beats: ["Subject Profile", "Initial Challenge", "Strategy Executed", "Lessons Learned"] },
  { id: "timeline-storytelling", name: "Timeline Storytelling", beats: ["Origin Date", "Key Inflection Milestones", "Present-Day Impact"] }
];

export const EDITING_TEMPLATES = [
  { id: "doc", name: "Documentary", pacing: "8-14s per scene", transitions: "Cross dissolve, L-cut audio bridges", graphics: "Archival lower thirds, subtle map zooms" },
  { id: "explainer", name: "Explainer", pacing: "4-7s per visual beat", transitions: "Whip pan, clean slide", graphics: "Animated callouts, icon diagrams, kinetic text" },
  { id: "listicle", name: "Listicle", pacing: "5-9s per beat", transitions: "Number card wipe, whoosh cut", graphics: "Bold numbered badges, progress bar" },
  { id: "educational", name: "Educational", pacing: "6-10s per concept", transitions: "Match cut, zoom fade", graphics: "Annotated charts, step checklists" },
  { id: "historical", name: "Historical", pacing: "9-15s per beat", transitions: "Film burn / slow dissolve", graphics: "Date stamps, parchment quotes, route maps" },
  { id: "mystery", name: "Mystery", pacing: "5-8s tension cuts", transitions: "Hard J-cut, vignette dip", graphics: "Redacted highlight bars, evidence pins" },
  { id: "shorts", name: "YouTube Shorts", pacing: "1.5-3s rapid beats", transitions: "Hard punch-in, snap cut", graphics: "Centered kinetic captions, high-contrast keywords" }
];

export function createWorkspaceStarterRecords(workspaceId: string, userId: string) {
  const now = new Date().toISOString();

  const hooks: HookRecord[] = [
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category: "curiosity",
      hook_text: "Most creators spend 10 hours editing the wrong part of their video—when the real drop-off happens in the first 12 seconds.",
      score_clarity: 9.2,
      score_relevance: 8.8,
      score_curiosity: 9.0,
      score_credibility: 8.5,
      notes: "Template example (is_demo). Customize for your niche.",
      is_favorite: true,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    },
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category: "mystery",
      hook_text: "In 1998, a single shipping container vanished from radar for 11 days—and what showed up inside rewrote maritime safety rules.",
      score_clarity: 9.0,
      score_relevance: 8.4,
      score_curiosity: 9.5,
      score_credibility: 8.2,
      notes: "Template mystery structure (is_demo). Verify facts before publishing.",
      is_favorite: false,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    },
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category: "educational",
      hook_text: "If you understand this one economic feedback loop, every headline about supply chains suddenly makes sense.",
      score_clarity: 8.9,
      score_relevance: 9.0,
      score_curiosity: 8.6,
      score_credibility: 9.1,
      notes: "Template educational framing (is_demo).",
      is_favorite: false,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    }
  ];

  const prompts: PromptRecord[] = [
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category_slug: "scripts",
      title: "Documentary Cold Open & Retention Outline",
      folder: "Script Templates",
      tags: ["documentary", "retention", "cold-open"],
      variables: ["topic", "audience", "duration_minutes"],
      prompt_body:
        "Write a documentary cold open for {{topic}} aimed at {{audience}} ({{duration_minutes}} min video). Open with a concrete scene, introduce one clear open loop without clickbait, and outline 4 narrative chapters.",
      version: 1,
      is_favorite: true,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    },
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category_slug: "thumbnails",
      title: "High-Contrast Minimalist Thumbnail Prompt",
      folder: "Thumbnail Prompts",
      tags: ["minimalist", "high-contrast", "16:9"],
      variables: ["subject", "emotion", "color_accent"],
      prompt_body:
        "Editorial documentary thumbnail composition featuring {{subject}}, dramatic rim lighting, deep charcoal background, subtle {{color_accent}} focal highlight, uncluttered right third reserved for 2-3 bold words, crisp mobile legibility, 16:9.",
      version: 1,
      is_favorite: true,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    },
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category_slug: "seo",
      title: "Search-Intent Title & Chapter Pack",
      folder: "Growth & SEO",
      tags: ["seo", "titles", "chapters"],
      variables: ["working_title", "primary_keyword"],
      prompt_body:
        "Generate 6 non-clickbait YouTube title variations for {{working_title}} targeting {{primary_keyword}}, plus a structured description, timestamp chapters, and 12 relevant tags without keyword stuffing.",
      version: 1,
      is_favorite: false,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    }
  ];

  const sops: SopRecord[] = [
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      category: "quality_control",
      title: "Faceless Video Pre-Publish QC Checklist",
      description: "Standard quality gate before moving a video from Review to Ready to Publish.",
      steps: [
        { id: "s1", title: "Fact & Source Verification", details: "Confirm all statistics, dates, and claims match primary sources.", required: true },
        { id: "s2", title: "Audio Loudness & Pacing Check", details: "Verify narration is normalized (-14 LUFS target) with zero clipped breaths.", required: true },
        { id: "s3", title: "Mobile Thumbnail Legibility", details: "Inspect 1280x720 thumbnail at 160px width to confirm readability.", required: true },
        { id: "s4", title: "Disclosures & Licensing", details: "Attach affiliate/sponsor disclosures and verify B-roll license attribution.", required: true }
      ],
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    }
  ];

  const workflows: WorkflowRecord[] = [
    {
      id: crypto.randomUUID(),
      workspace_id: workspaceId,
      name: "End-to-End Video Blueprint Chain",
      description: "Chains Research → Strategy → Script → Thumbnail → Production → SEO agents with human approval gates.",
      trigger_type: "manual",
      agent_chain: ["research", "strategy", "script", "thumbnail", "production", "seo"],
      is_active: true,
      is_demo: true,
      created_by: userId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    }
  ];

  return { hooks, prompts, sops, workflows };
}
