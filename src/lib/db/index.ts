import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AIProviderConfigRecord,
  AIProviderSecretRecord,
  AIUsageLogRecord,
  AffiliateCampaignRecord,
  AnalyticsSnapshotRecord,
  AssetRecord,
  AuditLogRecord,
  ChannelRecord,
  ChannelStrategyRecord,
  ClientRecord,
  CommentRecord,
  CompetitorRecord,
  ContentCalendarRecord,
  ContentItemRecord,
  EncryptedCredentialRecord,
  FeatureFlagRecord,
  FreelancerRecord,
  HookRecord,
  IntegrationRecord,
  MonetizationProjectRecord,
  NicheResearchRecord,
  NotificationRecord,
  ProductionProjectRecord,
  ProjectRecord,
  PromptRecord,
  SceneRecord,
  ScriptRecord,
  ScriptVersionRecord,
  SeoMetadataRecord,
  SopRecord,
  SponsorshipRecord,
  SubscriptionPlanRecord,
  SubscriptionRecord,
  TaskRecord,
  ThumbnailRecord,
  UsageCreditsRecord,
  UserRecord,
  VideoIdeaRecord,
  VoiceoverRecord,
  WorkflowRecord,
  WorkflowRunRecord,
  WorkspaceInvitationRecord,
  WorkspaceMemberRecord,
  WorkspaceRecord,
  YouTubeConnectionRecord
} from "@/lib/types";
import {
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  createWorkspaceStarterRecords
} from "@/lib/db/seed";
import { hashPassword } from "@/lib/crypto";

export interface DatabaseState {
  users: UserRecord[];
  workspaces: WorkspaceRecord[];
  workspace_members: WorkspaceMemberRecord[];
  workspace_invitations: WorkspaceInvitationRecord[];
  clients: ClientRecord[];
  channels: ChannelRecord[];
  projects: ProjectRecord[];
  content_items: ContentItemRecord[];
  comments: CommentRecord[];
  niche_research: NicheResearchRecord[];
  competitors: CompetitorRecord[];
  channel_strategies: ChannelStrategyRecord[];
  video_ideas: VideoIdeaRecord[];
  scripts: ScriptRecord[];
  script_versions: ScriptVersionRecord[];
  hooks: HookRecord[];
  thumbnails: ThumbnailRecord[];
  production_projects: ProductionProjectRecord[];
  scenes: SceneRecord[];
  assets: AssetRecord[];
  voiceovers: VoiceoverRecord[];
  seo_metadata: SeoMetadataRecord[];
  content_calendar: ContentCalendarRecord[];
  youtube_connections: YouTubeConnectionRecord[];
  analytics_snapshots: AnalyticsSnapshotRecord[];
  monetization_projects: MonetizationProjectRecord[];
  affiliate_campaigns: AffiliateCampaignRecord[];
  sponsorships: SponsorshipRecord[];
  freelancers: FreelancerRecord[];
  tasks: TaskRecord[];
  prompts: PromptRecord[];
  sops: SopRecord[];
  workflows: WorkflowRecord[];
  workflow_runs: WorkflowRunRecord[];
  ai_providers: AIProviderConfigRecord[];
  ai_provider_secrets: AIProviderSecretRecord[];
  encrypted_credentials: EncryptedCredentialRecord[];
  integrations: IntegrationRecord[];
  ai_usage_logs: AIUsageLogRecord[];
  subscription_plans: SubscriptionPlanRecord[];
  subscriptions: SubscriptionRecord[];
  usage_credits: UsageCreditsRecord[];
  notifications: NotificationRecord[];
  audit_logs: AuditLogRecord[];
  feature_flags: FeatureFlagRecord[];
}

export type CollectionName = keyof DatabaseState;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

let supabaseAdminClient: SupabaseClient | null = null;
export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase environment variables are not configured.");
  }
  if (!supabaseAdminClient) {
    supabaseAdminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
  }
  return supabaseAdminClient;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "creator-os-db.json");

let writeQueue: Promise<void> = Promise.resolve();

function createInitialDbState(): DatabaseState {
  const now = new Date().toISOString();
  const demoUserId = "00000000-0000-4000-8000-000000000001";
  const demoWsId = "00000000-0000-4000-8000-000000000101";
  const demoChannelId = "00000000-0000-4000-8000-000000000201";
  const demoIdeaId = "00000000-0000-4000-8000-000000000301";
  const demoScriptId = "00000000-0000-4000-8000-000000000401";

  const includeDemoSeed =
    process.env.NODE_ENV !== "production" || process.env.CREATOR_OS_SEED_DEMO === "true";

  const starter = createWorkspaceStarterRecords(demoWsId, demoUserId);

  const demoUser: UserRecord = {
    id: demoUserId,
    email: "demo@creator-os.local",
    password_hash: hashPassword("CreatorOSDemo!2026"),
    email_verified: true,
    is_super_admin: true,
    full_name: "Demo Studio Owner",
    avatar_url: null,
    timezone: "UTC",
    preferred_theme: "dark",
    default_workspace_id: demoWsId,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  const demoWorkspace: WorkspaceRecord = {
    id: demoWsId,
    name: "Demo Automation Studio",
    slug: "demo-automation-studio",
    owner_id: demoUserId,
    workspace_type: "agency",
    monthly_spend_limit_usd: 50,
    spending_protection_enabled: true,
    is_demo: true,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  const demoChannel: ChannelRecord = {
    id: demoChannelId,
    workspace_id: demoWsId,
    name: "Chronicle Atlas (Demo Template)",
    handle: "@chronicleatlas_demo",
    niche: "Engineering & Infrastructure History",
    sub_niche: "Mega-projects & Forgotten Failures",
    youtube_channel_id: null,
    description: "Demo channel template showing how Creator OS structures faceless documentary channels.",
    target_audience: "Curious professionals & STEM enthusiasts aged 22-45",
    publishing_cadence: "2x/week",
    status: "planning",
    is_demo: true,
    created_by: demoUserId,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  const demoIdea: VideoIdeaRecord = {
    id: demoIdeaId,
    workspace_id: demoWsId,
    channel_id: demoChannelId,
    title: "Why the Shortest Transatlantic Cable Failed in 26 Days",
    angle: "Engineering hubris vs physics — documentary breakdown",
    target_audience: "History & engineering documentary viewers",
    video_type: "long_form",
    framework: "Mystery Reveal",
    pipeline_stage: "script",
    priority: "high",
    due_date: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
    notes: "Demo template project (is_demo = true). Connect an AI provider to regenerate or expand.",
    comments: [],
    attachments: [],
    is_demo: true,
    created_by: demoUserId,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  const demoScript: ScriptRecord = {
    id: demoScriptId,
    workspace_id: demoWsId,
    channel_id: demoChannelId,
    video_idea_id: demoIdeaId,
    title: "Why the 1858 Transatlantic Cable Failed in 26 Days",
    topic: "1858 Transatlantic Telegraph Cable",
    target_audience: "Documentary & engineering history viewers",
    language: "English",
    duration_minutes: 10,
    video_type: "long_form",
    tone: "Documentary",
    storytelling_style: "Documentary storytelling",
    target_word_count: 1500,
    cta_objective: "Subscribe for weekly engineering documentaries",
    research_sources: "Public historical telegraph archives (template example)",
    title_suggestions: [
      "How 2,000 Volts Destroyed the First Transatlantic Cable",
      "The 26-Day Engineering Disaster That Linked Two Continents"
    ],
    opening_hooks: [
      "In August 1858, Queen Victoria sent a 98-word message across the Atlantic—and it took 16 hours to arrive."
    ],
    content_md: `# Cold Open\nIn August 1858, Queen Victoria sent a 98-word greeting across the Atlantic Ocean. By modern standards, that text fits inside half a tweet. Yet it took over sixteen hours to transmit—and within four weeks, the entire cable was dead.\n\n# Act 1: The Impossible Premise\nBefore 1858, news between London and New York moved at the speed of steamships. Investors backed an audacious plan: lay 2,500 miles of copper wrapped in gutta-percha across an uncharted abyssal plain.\n\n# Act 2: The Hidden Physics\n[RETENTION LOOP] What nobody accounted for wasn't storms or sharks—it was capacitance. Long underwater cables smeared crisp electrical pulses into unreadable mush.\n\n# Act 3: Resolution & Legacy\nInstead of lowering voltage and using sensitive mirror galvanometers, chief electrician Wildman Whitehouse cranked induction coils up to 2,000 volts, frying the insulation forever.\n\n# Closing CTA\nIf you enjoy engineering stories where tiny physical details decide billion-dollar bets, subscribe for our next documentary deep dive.`,
    scene_breakdown: [
      {
        scene_number: 1,
        heading: "Cold Open — 1858 Telegraph Room",
        voiceover_text: "In August 1858, Queen Victoria sent a 98-word greeting across the Atlantic Ocean.",
        visual_suggestion: "Animated vintage Atlantic nautical map with glowing telegraph pulse",
        broll_suggestion: "Archival copper cable cross-section + ocean swell macro",
        on_screen_text: "1858 • 98 WORDS • 16 HOURS",
        sfx_suggestion: "Subtle Morse key click + deep sub-bass drone",
        duration_seconds: 12
      }
    ],
    retention_loops: [
      "At 02:15 — Reveal why boosting voltage actually made the signal worse."
    ],
    ending_cta: "Subscribe for weekly engineering documentaries.",
    word_count: 148,
    status: "draft",
    is_demo: true,
    created_by: demoUserId,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  return {
    users: includeDemoSeed ? [demoUser] : [],
    workspaces: includeDemoSeed ? [demoWorkspace] : [],
    workspace_members: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            user_id: demoUserId,
            role: "owner",
            invited_by: null,
            created_at: now,
            updated_at: now
          }
        ]
      : [],
    workspace_invitations: [],
    clients: [],
    channels: includeDemoSeed ? [demoChannel] : [],
    projects: [],
    content_items: [],
    comments: [],
    niche_research: [],
    competitors: [],
    channel_strategies: [],
    video_ideas: includeDemoSeed ? [demoIdea] : [],
    scripts: includeDemoSeed ? [demoScript] : [],
    script_versions: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            script_id: demoScriptId,
            version_number: 1,
            title: demoScript.title,
            content_md: demoScript.content_md,
            change_summary: "Initial demo template draft",
            created_by: demoUserId,
            created_at: now
          }
        ]
      : [],
    hooks: includeDemoSeed ? starter.hooks : [],
    thumbnails: [],
    production_projects: [],
    scenes: [],
    assets: [],
    voiceovers: [],
    seo_metadata: [],
    content_calendar: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            channel_id: demoChannelId,
            video_idea_id: demoIdeaId,
            title: "Transatlantic Cable Documentary (Demo Schedule)",
            scheduled_date: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
            scheduled_time: "15:00",
            production_status: "script",
            checklist: [
              { id: "c1", label: "Verify historical dates", done: true },
              { id: "c2", label: "Generate voiceover narration", done: false },
              { id: "c3", label: "Export 1280x720 thumbnail", done: false }
            ],
            reminder_enabled: true,
            is_demo: true,
            created_by: demoUserId,
            created_at: now,
            updated_at: now,
            deleted_at: null
          }
        ]
      : [],
    youtube_connections: [],
    analytics_snapshots: [],
    monetization_projects: [],
    affiliate_campaigns: [],
    sponsorships: [],
    freelancers: [],
    tasks: [],
    prompts: includeDemoSeed ? starter.prompts : [],
    sops: includeDemoSeed ? starter.sops : [],
    workflows: includeDemoSeed ? starter.workflows : [],
    workflow_runs: [],
    ai_providers: [],
    ai_provider_secrets: [],
    encrypted_credentials: [],
    integrations: [],
    ai_usage_logs: [],
    subscription_plans: DEFAULT_SUBSCRIPTION_PLANS,
    subscriptions: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            plan_code: "agency",
            billing_provider: "none",
            external_customer_id: null,
            external_subscription_id: null,
            status: "active",
            current_period_end: null,
            created_at: now,
            updated_at: now
          }
        ]
      : [],
    usage_credits: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            total_credits: 25000,
            used_credits: 0,
            reset_at: new Date(Date.now() + 30 * 86400000).toISOString(),
            updated_at: now
          }
        ]
      : [],
    notifications: includeDemoSeed
      ? [
          {
            id: crypto.randomUUID(),
            workspace_id: demoWsId,
            user_id: demoUserId,
            title: "Welcome to CREATOR OS",
            body: "Connect your own AI provider API key in AI Studio to enable BYOK AI workflows.",
            category: "setup",
            is_read: false,
            created_at: now
          }
        ]
      : [],
    audit_logs: [],
    feature_flags: DEFAULT_FEATURE_FLAGS
  };
}

async function ensureLocalDb(): Promise<DatabaseState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    const defaults = createInitialDbState();
    return { ...defaults, ...parsed };
  } catch {
    const initial = createInitialDbState();
    await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

async function readSupabaseDb(): Promise<DatabaseState> {
  const sb = getSupabaseAdmin();
  const tableNames: Array<CollectionName | "profiles"> = [
    "users",
    "profiles",
    "workspaces",
    "workspace_members",
    "workspace_invitations",
    "clients",
    "channels",
    "projects",
    "content_items",
    "comments",
    "niche_research",
    "competitors",
    "channel_strategies",
    "video_ideas",
    "scripts",
    "script_versions",
    "hooks",
    "thumbnails",
    "production_projects",
    "scenes",
    "assets",
    "voiceovers",
    "seo_metadata",
    "content_calendar",
    "youtube_connections",
    "analytics_snapshots",
    "monetization_projects",
    "affiliate_campaigns",
    "sponsorships",
    "freelancers",
    "tasks",
    "prompts",
    "sops",
    "workflows",
    "workflow_runs",
    "ai_providers",
    "ai_provider_secrets",
    "encrypted_credentials",
    "integrations",
    "ai_usage_logs",
    "subscription_plans",
    "subscriptions",
    "usage_credits",
    "notifications",
    "audit_logs",
    "feature_flags"
  ];

  const results = await Promise.all(tableNames.map((t) => sb.from(t).select("*")));
  const map = new Map<string, unknown[]>();
  tableNames.forEach((name, idx) => {
    map.set(name, (results[idx].data as unknown[]) || []);
  });

  const profiles = (map.get("profiles") || []) as Array<Record<string, unknown>>;
  const rawUsers = (map.get("users") || []) as Array<Record<string, unknown>>;
  const mergedUsers = rawUsers.map((u) => {
    const p = profiles.find((pr) => pr.id === u.id) || {};
    return {
      ...u,
      full_name: (p.full_name as string) ?? "",
      avatar_url: (p.avatar_url as string | null) ?? null,
      timezone: (p.timezone as string) ?? "UTC",
      preferred_theme: (p.preferred_theme as "dark" | "light") ?? "dark",
      default_workspace_id: (p.default_workspace_id as string | null) ?? null
    } as UserRecord;
  });

  const plans = map.get("subscription_plans") as SubscriptionPlanRecord[];
  const flags = map.get("feature_flags") as FeatureFlagRecord[];

  return {
    users: mergedUsers,
    workspaces: (map.get("workspaces") || []) as WorkspaceRecord[],
    workspace_members: (map.get("workspace_members") || []) as WorkspaceMemberRecord[],
    workspace_invitations: (map.get("workspace_invitations") || []) as WorkspaceInvitationRecord[],
    clients: (map.get("clients") || []) as ClientRecord[],
    channels: (map.get("channels") || []) as ChannelRecord[],
    projects: (map.get("projects") || []) as ProjectRecord[],
    content_items: (map.get("content_items") || []) as ContentItemRecord[],
    comments: (map.get("comments") || []) as CommentRecord[],
    niche_research: (map.get("niche_research") || []) as NicheResearchRecord[],
    competitors: (map.get("competitors") || []) as CompetitorRecord[],
    channel_strategies: (map.get("channel_strategies") || []) as ChannelStrategyRecord[],
    video_ideas: (map.get("video_ideas") || []) as VideoIdeaRecord[],
    scripts: (map.get("scripts") || []) as ScriptRecord[],
    script_versions: (map.get("script_versions") || []) as ScriptVersionRecord[],
    hooks: (map.get("hooks") || []) as HookRecord[],
    thumbnails: (map.get("thumbnails") || []) as ThumbnailRecord[],
    production_projects: (map.get("production_projects") || []) as ProductionProjectRecord[],
    scenes: (map.get("scenes") || []) as SceneRecord[],
    assets: (map.get("assets") || []) as AssetRecord[],
    voiceovers: (map.get("voiceovers") || []) as VoiceoverRecord[],
    seo_metadata: (map.get("seo_metadata") || []) as SeoMetadataRecord[],
    content_calendar: (map.get("content_calendar") || []) as ContentCalendarRecord[],
    youtube_connections: (map.get("youtube_connections") || []) as YouTubeConnectionRecord[],
    analytics_snapshots: (map.get("analytics_snapshots") || []) as AnalyticsSnapshotRecord[],
    monetization_projects: (map.get("monetization_projects") || []) as MonetizationProjectRecord[],
    affiliate_campaigns: (map.get("affiliate_campaigns") || []) as AffiliateCampaignRecord[],
    sponsorships: (map.get("sponsorships") || []) as SponsorshipRecord[],
    freelancers: (map.get("freelancers") || []) as FreelancerRecord[],
    tasks: (map.get("tasks") || []) as TaskRecord[],
    prompts: (map.get("prompts") || []) as PromptRecord[],
    sops: (map.get("sops") || []) as SopRecord[],
    workflows: (map.get("workflows") || []) as WorkflowRecord[],
    workflow_runs: (map.get("workflow_runs") || []) as WorkflowRunRecord[],
    ai_providers: (map.get("ai_providers") || []) as AIProviderConfigRecord[],
    ai_provider_secrets: (map.get("ai_provider_secrets") || []) as AIProviderSecretRecord[],
    encrypted_credentials: (map.get("encrypted_credentials") || []) as EncryptedCredentialRecord[],
    integrations: (map.get("integrations") || []) as IntegrationRecord[],
    ai_usage_logs: (map.get("ai_usage_logs") || []) as AIUsageLogRecord[],
    subscription_plans: plans.length > 0 ? plans : DEFAULT_SUBSCRIPTION_PLANS,
    subscriptions: (map.get("subscriptions") || []) as SubscriptionRecord[],
    usage_credits: (map.get("usage_credits") || []) as UsageCreditsRecord[],
    notifications: (map.get("notifications") || []) as NotificationRecord[],
    audit_logs: (map.get("audit_logs") || []) as AuditLogRecord[],
    feature_flags: flags.length > 0 ? flags : DEFAULT_FEATURE_FLAGS
  };
}

async function syncSupabaseMutations(before: DatabaseState, after: DatabaseState): Promise<void> {
  const sb = getSupabaseAdmin();

  // Users + Profiles split
  const beforeUsersMap = new Map(before.users.map((u) => [u.id, JSON.stringify(u)]));
  for (const u of after.users) {
    if (beforeUsersMap.get(u.id) !== JSON.stringify(u)) {
      await sb.from("users").upsert({
        id: u.id,
        email: u.email,
        password_hash: u.password_hash,
        email_verified: u.email_verified,
        is_super_admin: u.is_super_admin,
        created_at: u.created_at,
        updated_at: u.updated_at,
        deleted_at: u.deleted_at
      });
      await sb.from("profiles").upsert({
        id: u.id,
        full_name: u.full_name,
        avatar_url: u.avatar_url,
        timezone: u.timezone,
        preferred_theme: u.preferred_theme,
        default_workspace_id: u.default_workspace_id,
        created_at: u.created_at,
        updated_at: u.updated_at
      });
    }
  }

  // Standard collections ordered so foreign keys succeed cleanly
  const orderedCollections: CollectionName[] = [
    "workspaces",
    "workspace_members",
    "workspace_invitations",
    "clients",
    "channels",
    "projects",
    "content_items",
    "comments",
    "niche_research",
    "competitors",
    "channel_strategies",
    "video_ideas",
    "scripts",
    "script_versions",
    "hooks",
    "thumbnails",
    "production_projects",
    "scenes",
    "assets",
    "voiceovers",
    "seo_metadata",
    "content_calendar",
    "youtube_connections",
    "analytics_snapshots",
    "monetization_projects",
    "affiliate_campaigns",
    "sponsorships",
    "freelancers",
    "tasks",
    "prompts",
    "sops",
    "workflows",
    "workflow_runs",
    "ai_providers",
    "ai_provider_secrets",
    "encrypted_credentials",
    "integrations",
    "ai_usage_logs",
    "subscription_plans",
    "subscriptions",
    "usage_credits",
    "notifications",
    "audit_logs",
    "feature_flags"
  ];

  for (const col of orderedCollections) {
    const pk = col === "feature_flags" ? "key" : "id";
    const beforeRows = before[col] as unknown as Array<Record<string, unknown>>;
    const afterRows = after[col] as unknown as Array<Record<string, unknown>>;
    const beforeMap = new Map(beforeRows.map((r) => [String(r[pk]), JSON.stringify(r)]));
    const afterIds = new Set(afterRows.map((r) => String(r[pk])));

    const changed = afterRows.filter((r) => beforeMap.get(String(r[pk])) !== JSON.stringify(r));
    if (changed.length > 0) {
      const { error } = await sb.from(col).upsert(changed);
      if (error) {
        throw new Error(`Supabase upsert(${col}) failed: ${error.message}`);
      }
    }
    const removedIds = beforeRows
      .map((r) => String(r[pk]))
      .filter((id) => !afterIds.has(id));
    if (removedIds.length > 0) {
      const { error } = await sb.from(col).delete().in(pk, removedIds);
      if (error) {
        throw new Error(`Supabase delete(${col}) failed: ${error.message}`);
      }
    }
  }
}

export async function readDb(): Promise<DatabaseState> {
  if (isSupabaseConfigured()) {
    return readSupabaseDb();
  }
  return ensureLocalDb();
}

export async function mutateDb<T>(mutator: (db: DatabaseState) => Promise<T> | T): Promise<T> {
  if (isSupabaseConfigured()) {
    const before = await readSupabaseDb();
    const after = JSON.parse(JSON.stringify(before)) as DatabaseState;
    const result = await mutator(after);
    await syncSupabaseMutations(before, after);
    return result;
  }
  let result!: T;
  const run = writeQueue.then(async () => {
    const db = await ensureLocalDb();
    result = await mutator(db);
    const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmpFile, DB_FILE);
  });
  writeQueue = run.catch(() => undefined);
  await run;
  return result;
}

export async function listWorkspaceItems<K extends CollectionName>(
  collection: K,
  workspaceId: string
): Promise<DatabaseState[K]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from(collection).select("*").eq("workspace_id", workspaceId);
    if (error) {
      throw new Error(`Supabase select(${collection}) failed: ${error.message}`);
    }
    return ((data || []) as Array<{ deleted_at?: string | null }>).filter(
      (r) => !r.deleted_at
    ) as DatabaseState[K];
  }
  const db = await readDb();
  const rows = db[collection] as Array<{ workspace_id?: string; deleted_at?: string | null }>;
  return rows.filter(
    (row) => row.workspace_id === workspaceId && !row.deleted_at
  ) as DatabaseState[K];
}

export async function insertRecord<K extends CollectionName>(
  collection: K,
  record: DatabaseState[K][number]
): Promise<DatabaseState[K][number]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from(collection).insert(record).select("*").single();
    if (error) {
      throw new Error(`Supabase insert(${collection}) failed: ${error.message}`);
    }
    return data as DatabaseState[K][number];
  }
  return mutateDb((db) => {
    (db[collection] as Array<DatabaseState[K][number]>).unshift(record);
    return record;
  });
}

export async function updateWorkspaceRecord<K extends CollectionName>(
  collection: K,
  workspaceId: string,
  id: string,
  patch: Partial<DatabaseState[K][number]>
): Promise<DatabaseState[K][number] | null> {
  const updatedAt = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from(collection)
      .update({ ...patch, updated_at: updatedAt })
      .eq("id", id)
      .eq("workspace_id", workspaceId)
      .select("*")
      .single();
    if (error) {
      throw new Error(`Supabase update(${collection}) failed: ${error.message}`);
    }
    return data as DatabaseState[K][number];
  }
  return mutateDb((db) => {
    const rows = db[collection] as Array<{ id: string; workspace_id: string; updated_at?: string; deleted_at?: string | null }>;
    const idx = rows.findIndex((r) => r.id === id && r.workspace_id === workspaceId && !r.deleted_at);
    if (idx === -1) return null;
    rows[idx] = { ...rows[idx], ...patch, updated_at: updatedAt };
    return rows[idx] as DatabaseState[K][number];
  });
}

export async function softDeleteWorkspaceRecord<K extends CollectionName>(
  collection: K,
  workspaceId: string,
  id: string
): Promise<boolean> {
  const deletedAt = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb
      .from(collection)
      .update({ deleted_at: deletedAt })
      .eq("id", id)
      .eq("workspace_id", workspaceId);
    if (error) {
      throw new Error(`Supabase softDelete(${collection}) failed: ${error.message}`);
    }
    return true;
  }
  return mutateDb((db) => {
    const rows = db[collection] as Array<{ id: string; workspace_id: string; deleted_at?: string | null }>;
    const idx = rows.findIndex((r) => r.id === id && r.workspace_id === workspaceId && !r.deleted_at);
    if (idx === -1) return false;
    rows[idx] = { ...rows[idx], deleted_at: deletedAt };
    return true;
  });
}

export async function logAuditEvent(params: {
  workspaceId: string | null;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const record: AuditLogRecord = {
    id: crypto.randomUUID(),
    workspace_id: params.workspaceId,
    actor_user_id: params.actorUserId,
    action: params.action,
    resource_type: params.resourceType,
    resource_id: params.resourceId ?? null,
    metadata: params.metadata ?? {},
    ip_address: null,
    created_at: new Date().toISOString()
  };
  await insertRecord("audit_logs", record);
}
