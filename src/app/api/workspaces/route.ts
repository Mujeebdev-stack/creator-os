import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  WORKSPACE_COOKIE_NAME,
  getAuthContext,
  requireWorkspaceAccess
} from "@/lib/auth/session";
import { logAuditEvent, mutateDb } from "@/lib/db";
import { createWorkspaceStarterRecords } from "@/lib/db/seed";
import type { WorkspaceRecord } from "@/lib/types";

const CreateWorkspaceSchema = z.object({
  name: z.string().min(2).max(80),
  workspace_type: z.enum(["creator", "personal", "agency", "team"]).default("creator")
});

const SwitchOrUpdateSchema = z.object({
  action: z.enum(["switch", "update_settings"]),
  workspaceId: z.string().uuid().optional(),
  name: z.string().min(2).max(80).optional(),
  monthly_spend_limit_usd: z.number().min(0).max(100000).optional(),
  spending_protection_enabled: z.boolean().optional()
});

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  return NextResponse.json({
    workspaces: ctx.workspaces,
    activeWorkspace: ctx.activeWorkspace
  });
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = CreateWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workspace details" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const wsId = crypto.randomUUID();
  const slugBase = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ws";
  const ws: WorkspaceRecord = {
    id: wsId,
    name: parsed.data.name.trim(),
    slug: `${slugBase}-${wsId.slice(0, 6)}`,
    owner_id: ctx.user.id,
    workspace_type: parsed.data.workspace_type,
    monthly_spend_limit_usd: 25,
    spending_protection_enabled: true,
    is_demo: false,
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  const starter = createWorkspaceStarterRecords(wsId, ctx.user.id);

  await mutateDb((db) => {
    db.workspaces.push(ws);
    db.workspace_members.push({
      id: crypto.randomUUID(),
      workspace_id: wsId,
      user_id: ctx.user.id,
      role: "owner",
      invited_by: null,
      created_at: now,
      updated_at: now
    });
    db.subscriptions.push({
      id: crypto.randomUUID(),
      workspace_id: wsId,
      plan_code: "agency",
      billing_provider: "none",
      external_customer_id: null,
      external_subscription_id: null,
      status: "active",
      current_period_end: null,
      created_at: now,
      updated_at: now
    });
    db.usage_credits.push({
      id: crypto.randomUUID(),
      workspace_id: wsId,
      total_credits: 25000,
      used_credits: 0,
      reset_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      updated_at: now
    });
    db.hooks.push(...starter.hooks);
    db.prompts.push(...starter.prompts);
    db.sops.push(...starter.sops);
    db.workflows.push(...starter.workflows);
  });

  const store = await cookies();
  store.set(WORKSPACE_COOKIE_NAME, wsId, { httpOnly: true, sameSite: "lax", path: "/" });
  await logAuditEvent({
    workspaceId: wsId,
    actorUserId: ctx.user.id,
    action: "workspace.created",
    resourceType: "workspace",
    resourceId: wsId
  });

  return NextResponse.json({ ok: true, workspace: { ...ws, role: "owner" } });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const parsed = SwitchOrUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (parsed.data.action === "switch") {
    const access = await requireWorkspaceAccess("viewer", parsed.data.workspaceId);
    if (!access.ok) return access.response;
    const store = await cookies();
    store.set(WORKSPACE_COOKIE_NAME, access.workspace.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
    return NextResponse.json({ ok: true, activeWorkspace: access.workspace });
  }

  const access = await requireWorkspaceAccess("admin", parsed.data.workspaceId);
  if (!access.ok) return access.response;

  const updated = await mutateDb((db) => {
    const ws = db.workspaces.find((w) => w.id === access.workspace.id);
    if (!ws) return null;
    if (parsed.data.name) ws.name = parsed.data.name;
    if (parsed.data.monthly_spend_limit_usd !== undefined) {
      ws.monthly_spend_limit_usd = parsed.data.monthly_spend_limit_usd;
    }
    if (parsed.data.spending_protection_enabled !== undefined) {
      ws.spending_protection_enabled = parsed.data.spending_protection_enabled;
    }
    ws.updated_at = new Date().toISOString();
    return ws;
  });

  return NextResponse.json({ ok: true, workspace: updated });
}
