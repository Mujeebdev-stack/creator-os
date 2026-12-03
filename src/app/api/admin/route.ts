import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { logAuditEvent, mutateDb, readDb } from "@/lib/db";

const AdminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_plan"),
    plan_code: z.string(),
    monthly_price_usd: z.number().min(0),
    monthly_price_pkr: z.number().min(0),
    max_channels: z.number().int().min(1),
    monthly_ai_credits: z.number().int().min(0),
    is_active: z.boolean()
  }),
  z.object({
    action: z.literal("toggle_flag"),
    key: z.string(),
    enabled: z.boolean()
  }),
  z.object({
    action: z.literal("adjust_credits"),
    workspace_id: z.string().uuid(),
    total_credits: z.number().int().min(0),
    used_credits: z.number().int().min(0).optional()
  }),
  z.object({
    action: z.literal("toggle_admin"),
    user_id: z.string().uuid(),
    is_super_admin: z.boolean()
  })
]);

async function requireSuperAdmin() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { ok: false as const, response: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  if (!ctx.user.is_super_admin) {
    return { ok: false as const, response: NextResponse.json({ error: "Super admin access required" }, { status: 403 }) };
  }
  return { ok: true as const, ctx };
}

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin.ok) return admin.response;

  const db = await readDb();
  return NextResponse.json({
    users: db.users.map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      email_verified: u.email_verified,
      is_super_admin: u.is_super_admin,
      created_at: u.created_at
    })),
    workspaces: db.workspaces,
    plans: db.subscription_plans,
    subscriptions: db.subscriptions,
    credits: db.usage_credits,
    featureFlags: db.feature_flags,
    apiErrors: db.ai_usage_logs.filter((l) => l.status === "error").slice(0, 40),
    auditLogs: db.audit_logs.slice(0, 50),
    workflowRuns: db.workflow_runs.slice(0, 30)
  });
}

export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin.ok) return admin.response;

  const body = await req.json();
  const parsed = AdminActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin action payload" }, { status: 400 });
  }

  const data = parsed.data;
  await mutateDb((db) => {
    const now = new Date().toISOString();
    if (data.action === "update_plan") {
      const plan = db.subscription_plans.find((p) => p.plan_code === data.plan_code);
      if (plan) {
        plan.monthly_price_usd = data.monthly_price_usd;
        plan.monthly_price_pkr = data.monthly_price_pkr;
        plan.max_channels = data.max_channels;
        plan.monthly_ai_credits = data.monthly_ai_credits;
        plan.is_active = data.is_active;
        plan.updated_at = now;
      }
    } else if (data.action === "toggle_flag") {
      const flag = db.feature_flags.find((f) => f.key === data.key);
      if (flag) {
        flag.enabled = data.enabled;
        flag.updated_at = now;
      }
    } else if (data.action === "adjust_credits") {
      const cred = db.usage_credits.find((c) => c.workspace_id === data.workspace_id);
      if (cred) {
        cred.total_credits = data.total_credits;
        if (data.used_credits !== undefined) cred.used_credits = data.used_credits;
        cred.updated_at = now;
      }
    } else if (data.action === "toggle_admin") {
      const u = db.users.find((x) => x.id === data.user_id);
      if (u && u.id !== admin.ctx.user.id) {
        u.is_super_admin = data.is_super_admin;
        u.updated_at = now;
      }
    }
  });

  await logAuditEvent({
    workspaceId: admin.ctx.activeWorkspace?.id ?? null,
    actorUserId: admin.ctx.user.id,
    action: `admin.${data.action}`,
    resourceType: "admin",
    metadata: data
  });

  return NextResponse.json({ ok: true });
}
