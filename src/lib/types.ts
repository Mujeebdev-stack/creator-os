export type WorkspaceRole = "owner" | "admin" | "manager" | "editor" | "viewer";

export type PipelineStage =
  | "ideas"
  | "research"
  | "script"
  | "voiceover"
  | "thumbnail"
  | "editing"
  | "review"
  | "ready_to_publish"
  | "published";

export type AIProviderCategory = "text" | "image" | "voice" | "research";

export type ModelSelectionMode =
  | "auto"
  | "cheapest"
  | "fastest"
  | "best_quality"
  | "custom";

export type AITaskType =
  | "simple_titles"
  | "video_ideas"
  | "competitor_analysis"
  | "long_scripts"
  | "complex_strategy"
  | "script_review"
  | "thumbnail_prompts"
  | "seo_metadata"
  | "image_generation"
  | "voice_generation"
  | "general_assistant";

export interface UserRecord {
  id: string;
  email: string;
  password_hash: string | null;
  email_verified: boolean;
  is_super_admin: boolean;
  full_name: string;
  avatar_url: string | null;
  timezone: string;
  preferred_theme: "dark" | "light";
  default_workspace_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  workspace_type: "creator" | "personal" | "agency" | "team";
  monthly_spend_limit_usd: number;
  spending_protection_enabled: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ClientRecord {
  id: string;
  workspace_id: string;
  name: string;
  company: string;
  contact_email: string;
  status: "onboarding" | "active" | "paused" | "archived";
  reporting_notes: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ProjectRecord {
  id: string;
  workspace_id: string;
  client_id: string | null;
  channel_id: string | null;
  title: string;
  description: string;
  status: "planning" | "active" | "in_review" | "approved" | "completed" | "archived";
  due_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ContentItemRecord {
  id: string;
  workspace_id: string;
  project_id: string | null;
  channel_id: string | null;
  client_id: string | null;
  title: string;
  content_type: "long_form" | "shorts" | "community_post";
  pipeline_stage: PipelineStage;
  approval_status: "draft" | "pending_approval" | "changes_requested" | "approved";
  assigned_to: string | null;
  approved_by: string | null;
  approved_at: string | null;
  due_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CommentRecord {
  id: string;
  workspace_id: string;
  resource_type: "project" | "content_item" | "script" | "thumbnail" | "task";
  resource_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface EncryptedCredentialRecord {
  id: string;
  workspace_id: string;
  provider_slug: string;
  encrypted_api_key: string;
  key_hint: string;
  validation_status: "untested" | "valid" | "invalid";
  last_validated_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IntegrationRecord {
  id: string;
  workspace_id: string;
  provider_slug: string;
  status: "disconnected" | "connected" | "error";
  config_json: Record<string, unknown>;
  connected_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMemberRecord {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceInvitationRecord {
  id: string;
  workspace_id: string;
  email: string;
  role: Exclude<WorkspaceRole, "owner">;
  token: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  invited_by: string;
  expires_at: string;
  created_at: string;
}

export interface ChannelRecord {
  id: string;
  workspace_id: string;
  client_id?: string | null;
  name: string;
  handle: string;
  niche: string;
  sub_niche: string;
  youtube_channel_id: string | null;
  description: string;
  target_audience: string;
  publishing_cadence: string;
  status: "planning" | "active" | "paused" | "archived";
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface NicheResearchRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  niche_name: string;
  sub_niche: string;
  micro_niche: string;
  classification: "evergreen" | "trending" | "hybrid";
  audience_demand_notes: string;
  competition_notes: string;
  monetization_potential: string;
  content_difficulty: string;
  production_complexity: string;
  long_form_vs_shorts: string;
  data_source_label: "ai_estimate" | "verified_api" | "user_notes";
  report_json: {
    target_audience?: string;
    content_opportunities?: string[];
    competitor_landscape?: string;
    monetization_opportunities?: string[];
    potential_risks?: string[];
    recommended_formats?: string[];
    suggested_positioning?: string;
    confidence_note?: string;
  };
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CompetitorRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  competitor_name: string;
  youtube_channel_url: string | null;
  youtube_channel_id: string | null;
  sample_video_url: string | null;
  description: string;
  publishing_frequency: string;
  avg_video_length: string;
  title_patterns: string[];
  thumbnail_patterns: string[];
  content_gaps: string[];
  public_stats: {
    subscriber_count?: number | null;
    view_count?: number | null;
    video_count?: number | null;
    recent_titles?: string[];
    fetched_via?: string;
  };
  data_source: "youtube_public_api" | "ai_analysis" | "manual";
  analysis_json: Record<string, unknown>;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ChannelStrategyRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  channel_identity: string;
  target_audience: string;
  content_promise: string;
  tone_of_voice: string;
  visual_identity: string;
  video_format: string;
  usp: string;
  publishing_frequency: string;
  monetization_models: string[];
  audience_psychology: Record<string, string>;
  viral_frameworks: string[];
  positioning_doc_md: string;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface VideoIdeaRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  title: string;
  angle: string;
  target_audience: string;
  video_type: "long_form" | "shorts";
  framework: string;
  pipeline_stage: PipelineStage;
  priority: "low" | "medium" | "high";
  due_date: string | null;
  notes: string;
  comments?: Array<{ id: string; author: string; text: string; created_at: string }>;
  attachments?: string[];
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ScriptSceneItem {
  scene_number: number;
  heading: string;
  voiceover_text: string;
  visual_suggestion: string;
  broll_suggestion: string;
  on_screen_text: string;
  sfx_suggestion: string;
  duration_seconds: number;
}

export interface ScriptRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  video_idea_id: string | null;
  title: string;
  topic: string;
  target_audience: string;
  language: string;
  duration_minutes: number;
  video_type: "long_form" | "shorts";
  tone: string;
  storytelling_style: string;
  target_word_count: number;
  cta_objective: string;
  research_sources: string;
  title_suggestions: string[];
  opening_hooks: string[];
  content_md: string;
  scene_breakdown: ScriptSceneItem[];
  retention_loops: string[];
  ending_cta: string;
  word_count: number;
  status: "draft" | "review" | "approved" | "archived";
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ScriptVersionRecord {
  id: string;
  workspace_id: string;
  script_id: string;
  version_number: number;
  title: string;
  content_md: string;
  change_summary: string;
  created_by: string | null;
  created_at: string;
}

export interface HookRecord {
  id: string;
  workspace_id: string;
  category:
    | "curiosity"
    | "shock"
    | "mystery"
    | "question"
    | "emotional"
    | "controversial"
    | "story"
    | "educational";
  hook_text: string;
  score_clarity: number;
  score_relevance: number;
  score_curiosity: number;
  score_credibility: number;
  notes: string;
  is_favorite: boolean;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ThumbnailRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  script_id: string | null;
  video_title: string;
  concept_summary: string;
  style: string;
  aspect_ratio: string;
  overlay_text: string;
  image_prompt: string;
  image_url: string | null;
  generation_status: "prompt_only" | "generated" | "uploaded";
  ab_variant_label: string;
  ctr_review: {
    readability?: number;
    subject_clarity?: number;
    contrast?: number;
    curiosity?: number;
    mobile_suitability?: number;
    title_alignment?: number;
    suggestions?: string[];
    disclaimer?: string;
  };
  experiment_ctr_pct: number | null;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ProductionProjectRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  script_id: string | null;
  name: string;
  editing_template: string;
  pipeline_stage: PipelineStage;
  notes: string;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SceneRecord {
  id: string;
  workspace_id: string;
  production_project_id: string;
  scene_order: number;
  narration_text: string;
  broll_type: string;
  main_visual: string;
  camera_movement: string;
  duration_seconds: number;
  transition_type: string;
  motion_graphic: string;
  sfx_cue: string;
  supporting_text: string;
  production_notes: string;
  created_at: string;
  updated_at: string;
}

export interface AssetRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  name: string;
  asset_type: "image" | "audio" | "video" | "document" | "prompt" | "template" | "brand";
  folder: string;
  tags: string[];
  file_url: string | null;
  mime_type: string | null;
  file_size_bytes: number;
  source_attribution: string;
  license_info: string;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface VoiceoverRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  script_id: string | null;
  title: string;
  provider: string;
  voice_id: string;
  language: string;
  emotion: string;
  speed: number;
  input_text: string;
  audio_format: "mp3" | "wav";
  audio_url: string | null;
  duration_seconds: number;
  estimated_cost_usd: number;
  status: "prepared" | "generated" | "failed";
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SeoMetadataRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  script_id: string | null;
  primary_title: string;
  title_variations: Array<{ title: string; angle: string }>;
  description_text: string;
  primary_keywords: string[];
  secondary_keywords: string[];
  tags: string[];
  hashtags: string[];
  chapters: Array<{ timestamp: string; title: string }>;
  pinned_comment: string;
  related_suggestions: string[];
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ContentCalendarRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  video_idea_id: string | null;
  title: string;
  scheduled_date: string;
  scheduled_time: string;
  production_status: PipelineStage;
  checklist: Array<{ id: string; label: string; done: boolean }>;
  reminder_enabled: boolean;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface YouTubeConnectionRecord {
  id: string;
  workspace_id: string;
  youtube_channel_id: string;
  channel_title: string;
  thumbnail_url: string | null;
  scopes: string[];
  access_token_encrypted: string | null;
  refresh_token_encrypted: string | null;
  token_expires_at: string | null;
  connected_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsSnapshotRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  snapshot_date: string;
  views: number;
  watch_time_hours: number;
  subscribers_gained: number;
  avg_view_duration_sec: number;
  impressions: number;
  ctr_pct: number | null;
  estimated_revenue_usd: number | null;
  source: "youtube_analytics_api";
  created_at: string;
}

export interface MonetizationProjectRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  category: "adsense" | "digital_product" | "community" | "email_funnel";
  title: string;
  offer_type: string;
  status: string;
  price_usd: number;
  notes: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface AffiliateCampaignRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  product_name: string;
  affiliate_url: string;
  disclosure_text: string;
  clicks_tracked: number;
  conversions_tracked: number;
  status: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SponsorshipRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  brand_name: string;
  contact_email: string;
  outreach_status: "prospect" | "contacted" | "negotiating" | "contracted" | "delivered" | "paid";
  deliverables: string;
  deal_value_usd: number;
  payment_status: "unpaid" | "invoiced" | "paid";
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FreelancerRecord {
  id: string;
  workspace_id: string;
  name: string;
  email: string;
  role_specialty: string;
  skills: string[];
  rate_info: string;
  performance_rating: number;
  status: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface TaskRecord {
  id: string;
  workspace_id: string;
  channel_id: string | null;
  freelancer_id: string | null;
  video_idea_id: string | null;
  title: string;
  description: string;
  task_type: string;
  status: "todo" | "in_progress" | "revision" | "done";
  deadline: string | null;
  payment_amount_usd: number;
  revision_notes: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PromptRecord {
  id: string;
  workspace_id: string;
  category_slug: string;
  title: string;
  folder: string;
  tags: string[];
  variables: string[];
  prompt_body: string;
  version: number;
  is_favorite: boolean;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SopRecord {
  id: string;
  workspace_id: string;
  category: string;
  title: string;
  description: string;
  steps: Array<{ id: string; title: string; details: string; required: boolean }>;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkflowRecord {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  trigger_type: string;
  agent_chain: string[];
  is_active: boolean;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkflowRunRecord {
  id: string;
  workspace_id: string;
  workflow_id: string | null;
  status: "queued" | "running" | "awaiting_approval" | "completed" | "failed";
  input_payload: Record<string, unknown>;
  step_outputs: Array<{
    agent: string;
    status: string;
    output: unknown;
    provider?: string;
    model?: string;
    requires_approval?: boolean;
  }>;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface AIProviderConfigRecord {
  id: string;
  workspace_id: string;
  provider_slug: string;
  category: AIProviderCategory;
  enabled: boolean;
  default_model: string;
  priority_order: number;
  last_test_status: "untested" | "ok" | "error";
  last_test_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIProviderSecretRecord {
  id: string;
  workspace_id: string;
  provider_slug: string;
  encrypted_api_key: string;
  key_hint: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIUsageLogRecord {
  id: string;
  workspace_id: string;
  user_id: string | null;
  channel_id: string | null;
  project_ref_id: string | null;
  task_type: string;
  provider_slug: string;
  model_id: string;
  input_tokens: number;
  output_tokens: number;
  image_count: number;
  audio_seconds: number;
  estimated_cost_usd: number;
  actual_cost_usd: number | null;
  fallback_used: boolean;
  status: "success" | "error";
  error_message: string | null;
  created_at: string;
}

export interface SubscriptionPlanRecord {
  id: string;
  plan_code: string;
  display_name: string;
  monthly_price_usd: number;
  monthly_price_pkr: number;
  max_channels: number;
  monthly_ai_credits: number;
  features: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionRecord {
  id: string;
  workspace_id: string;
  plan_code: string;
  billing_provider: "none" | "stripe" | "manual_pk" | "payfast" | "lemonsqueezy";
  external_customer_id: string | null;
  external_subscription_id: string | null;
  status: "active" | "trialing" | "past_due" | "canceled";
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsageCreditsRecord {
  id: string;
  workspace_id: string;
  total_credits: number;
  used_credits: number;
  reset_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  workspace_id: string;
  user_id: string | null;
  title: string;
  body: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  workspace_id: string | null;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

export interface FeatureFlagRecord {
  key: string;
  enabled: boolean;
  description: string;
  updated_at: string;
}
