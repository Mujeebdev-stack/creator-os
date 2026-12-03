-- ============================================================================
-- CREATOR OS — Row Level Security Policies
-- Strict workspace isolation; provider secrets inaccessible to client roles
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.workspace_role(ws_id UUID)
RETURNS TEXT AS $$
  SELECT role FROM public.workspace_members
  WHERE workspace_id = ws_id AND user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS across all workspace tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.niche_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.script_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thumbnails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voiceovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publishing_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monetization_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Users & Profiles: self-only
CREATE POLICY users_self_select ON public.users FOR SELECT USING (id = auth.uid());
CREATE POLICY profiles_self_all ON public.profiles FOR ALL USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Workspaces: members can read; owner/admin can update
CREATE POLICY workspaces_member_select ON public.workspaces FOR SELECT USING (public.is_workspace_member(id));
CREATE POLICY workspaces_owner_insert ON public.workspaces FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY workspaces_admin_update ON public.workspaces FOR UPDATE USING (public.workspace_role(id) IN ('owner', 'admin'));

-- Workspace members
CREATE POLICY members_select ON public.workspace_members FOR SELECT USING (public.is_workspace_member(workspace_id));
CREATE POLICY members_admin_manage ON public.workspace_members FOR ALL USING (public.workspace_role(workspace_id) IN ('owner', 'admin'));

-- Secrets tables: NO client access (service_role only)
CREATE POLICY secrets_deny_all ON public.ai_provider_secrets FOR ALL USING (FALSE);
CREATE POLICY yt_tokens_deny_all ON public.youtube_connections FOR ALL USING (FALSE);

-- Macro pattern for standard workspace-scoped tables:
-- Members can SELECT; owner/admin/editor can INSERT/UPDATE/DELETE
DO $$
DECLARE
  tbl TEXT;
  ws_tables TEXT[] := ARRAY[
    'channels', 'niche_research', 'competitors', 'channel_strategies',
    'video_ideas', 'scripts', 'script_versions', 'hooks', 'thumbnails',
    'production_projects', 'scenes', 'assets', 'voiceovers', 'seo_metadata',
    'content_calendar', 'publishing_records', 'analytics_snapshots',
    'monetization_projects', 'affiliate_campaigns', 'sponsorships',
    'freelancers', 'tasks', 'prompt_categories', 'prompts', 'sops',
    'workflows', 'workflow_runs', 'ai_providers', 'ai_usage_logs',
    'subscriptions', 'usage_credits', 'notifications', 'audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY ws_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I_select ON public.%I FOR SELECT USING (public.is_workspace_member(workspace_id));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_write ON public.%I FOR INSERT WITH CHECK (public.workspace_role(workspace_id) IN (''owner'', ''admin'', ''editor''));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_update ON public.%I FOR UPDATE USING (public.workspace_role(workspace_id) IN (''owner'', ''admin'', ''editor''));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY %I_delete ON public.%I FOR DELETE USING (public.workspace_role(workspace_id) IN (''owner'', ''admin''));',
      tbl, tbl
    );
  END LOOP;
END $$;
