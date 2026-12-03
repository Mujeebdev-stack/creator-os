import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import {
  insertRecord,
  listWorkspaceItems,
  logAuditEvent,
  mutateDb,
  readDb,
  softDeleteWorkspaceRecord,
  updateWorkspaceRecord,
  type CollectionName
} from "@/lib/db";

const ALLOWED_COLLECTIONS = new Set<CollectionName>([
  "clients",
  "channels",
  "projects",
  "content_items",
  "comments",
  "integrations",
  "niche_research",
  "competitors",
  "channel_strategies",
  "video_ideas",
  "scripts",
  "hooks",
  "thumbnails",
  "production_projects",
  "scenes",
  "assets",
  "voiceovers",
  "seo_metadata",
  "content_calendar",
  "monetization_projects",
  "affiliate_campaigns",
  "sponsorships",
  "freelancers",
  "tasks",
  "prompts",
  "sops",
  "workflows",
  "workflow_runs",
  "notifications"
]);

const NO_IS_DEMO = new Set<string>([
  "clients",
  "projects",
  "content_items",
  "comments",
  "integrations",
  "scenes",
  "workflow_runs",
  "notifications"
]);

const NO_SOFT_DELETE = new Set<string>([
  "integrations",
  "scenes",
  "workflow_runs",
  "notifications"
]);

const NO_CREATED_BY = new Set<string>([
  "monetization_projects",
  "affiliate_campaigns",
  "sponsorships",
  "freelancers",
  "tasks",
  "scenes",
  "workflow_runs",
  "notifications",
  "integrations"
]);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  const { collection } = await params;
  if (!ALLOWED_COLLECTIONS.has(collection as CollectionName)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
  }
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const items = await listWorkspaceItems(collection as CollectionName, access.workspace.id);
  return NextResponse.json({ items });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  const { collection } = await params;
  if (!ALLOWED_COLLECTIONS.has(collection as CollectionName)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
  }
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  const body = (await req.json()) as Record<string, unknown>;
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  // Enforce plan channel limits when creating channels
  if (collection === "channels") {
    const db = await readDb();
    const sub = db.subscriptions.find((s) => s.workspace_id === access.workspace.id);
    const plan = db.subscription_plans.find((p) => p.plan_code === (sub?.plan_code || "agency"));
    const activeChannels = db.channels.filter(
      (c) => c.workspace_id === access.workspace.id && !c.deleted_at
    );
    if (plan && activeChannels.length >= plan.max_channels) {
      return NextResponse.json(
        {
          error: `Channel limit (${plan.max_channels}) reached for your ${plan.display_name} plan. Upgrade or adjust limits in Admin.`
        },
        { status: 403 }
      );
    }
  }

  // Strip untrusted ownership fields and bind strictly to verified workspace/user
  const sanitized = { ...body };
  delete sanitized.id;
  delete sanitized.workspace_id;
  delete sanitized.created_by;
  delete sanitized.deleted_at;

  const record: Record<string, unknown> = {
    ...sanitized,
    id,
    workspace_id: access.workspace.id,
    created_at: now
  };
  if (!NO_CREATED_BY.has(collection)) record.created_by = access.ctx.user.id;
  if (!NO_IS_DEMO.has(collection)) record.is_demo = false;
  if (collection !== "workflow_runs" && collection !== "notifications") record.updated_at = now;
  if (!NO_SOFT_DELETE.has(collection)) record.deleted_at = null;

  if (collection === "scripts" && typeof record.content_md === "string") {
    record.word_count = record.content_md
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }

  const created = await insertRecord(collection as CollectionName, record as never);

  if (collection === "scripts") {
    await insertRecord("script_versions", {
      id: crypto.randomUUID(),
      workspace_id: access.workspace.id,
      script_id: id,
      version_number: 1,
      title: String((record as Record<string, unknown>).title || "Untitled Script"),
      content_md: String((record as Record<string, unknown>).content_md || ""),
      change_summary: "Initial version",
      created_by: access.ctx.user.id,
      created_at: now
    });
  }

  await logAuditEvent({
    workspaceId: access.workspace.id,
    actorUserId: access.ctx.user.id,
    action: `${collection}.created`,
    resourceType: collection,
    resourceId: id
  });

  return NextResponse.json({ ok: true, item: created });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  const { collection } = await params;
  if (!ALLOWED_COLLECTIONS.has(collection as CollectionName)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
  }
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  const body = (await req.json()) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : null;
  if (!id) {
    return NextResponse.json({ error: "Record id is required" }, { status: 400 });
  }

  const patch = { ...body };
  delete patch.id;
  delete patch.workspace_id;
  delete patch.created_by;

  if (collection === "scripts" && typeof patch.content_md === "string") {
    patch.word_count = patch.content_md.trim().split(/\s+/).filter(Boolean).length;
  }

  const updated = await updateWorkspaceRecord(
    collection as CollectionName,
    access.workspace.id,
    id,
    patch as never
  );

  if (!updated) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, item: updated });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  const { collection } = await params;
  if (!ALLOWED_COLLECTIONS.has(collection as CollectionName)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400 });
  }
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Record id query param is required" }, { status: 400 });
  }

  // Notifications & scenes may not have deleted_at
  if (collection === "notifications" || collection === "scenes") {
    await mutateDb((db) => {
      if (collection === "notifications") {
        db.notifications = db.notifications.filter(
          (n) => !(n.id === id && n.workspace_id === access.workspace.id)
        );
      } else {
        db.scenes = db.scenes.filter(
          (s) => !(s.id === id && s.workspace_id === access.workspace.id)
        );
      }
    });
    return NextResponse.json({ ok: true });
  }

  const ok = await softDeleteWorkspaceRecord(collection as CollectionName, access.workspace.id, id);
  if (!ok) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }

  await logAuditEvent({
    workspaceId: access.workspace.id,
    actorUserId: access.ctx.user.id,
    action: `${collection}.deleted`,
    resourceType: collection,
    resourceId: id
  });

  return NextResponse.json({ ok: true });
}
