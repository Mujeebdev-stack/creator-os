import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { logAuditEvent, mutateDb, readDb } from "@/lib/db";
import { createWorkspaceStarterRecords } from "@/lib/db/seed";
import { checkRateLimit, setSessionCookies } from "@/lib/auth/session";
import type { UserRecord, WorkspaceRecord } from "@/lib/types";

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().min(2).max(80),
  workspaceName: z.string().min(2).max(80).optional()
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`register:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many registration attempts. Please wait." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existingDb = await readDb();
    if (existingDb.users.some((u) => u.email.toLowerCase() === email && !u.deleted_at)) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    const workspaceId = crypto.randomUUID();
    const wsName = parsed.data.workspaceName?.trim() || `${parsed.data.fullName.split(" ")[0]}'s Studio`;
    const slugBase = wsName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "studio";
    const slug = `${slugBase}-${userId.slice(0, 6)}`;

    const user: UserRecord = {
      id: userId,
      email,
      password_hash: hashPassword(parsed.data.password),
      email_verified: false,
      is_super_admin: existingDb.users.length === 0,
      full_name: parsed.data.fullName.trim(),
      avatar_url: null,
      timezone: "UTC",
      preferred_theme: "dark",
      default_workspace_id: workspaceId,
      created_at: now,
      updated_at: now,
      deleted_at: null
    };

    const workspace: WorkspaceRecord = {
      id: workspaceId,
      name: wsName,
      slug,
      owner_id: userId,
      workspace_type: "personal",
      monthly_spend_limit_usd: 25,
      spending_protection_enabled: true,
      is_demo: false,
      created_at: now,
      updated_at: now,
      deleted_at: null
    };

    const starter = createWorkspaceStarterRecords(workspaceId, userId);

    await mutateDb((db) => {
      db.users.push(user);
      db.workspaces.push(workspace);
      db.workspace_members.push({
        id: crypto.randomUUID(),
        workspace_id: workspaceId,
        user_id: userId,
        role: "owner",
        invited_by: null,
        created_at: now,
        updated_at: now
      });
      db.subscriptions.push({
        id: crypto.randomUUID(),
        workspace_id: workspaceId,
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
        workspace_id: workspaceId,
        total_credits: 25000,
        used_credits: 0,
        reset_at: new Date(Date.now() + 30 * 86400000).toISOString(),
        updated_at: now
      });
      db.hooks.push(...starter.hooks);
      db.prompts.push(...starter.prompts);
      db.sops.push(...starter.sops);
      db.workflows.push(...starter.workflows);
      db.notifications.push({
        id: crypto.randomUUID(),
        workspace_id: workspaceId,
        user_id: userId,
        title: "Account Created — Verify Email & Configure AI",
        body: "Visit AI Studio to add an AI provider key and unlock live generation.",
        category: "onboarding",
        is_read: false,
        created_at: now
      });
    });

    await setSessionCookies(user, workspaceId);
    await logAuditEvent({
      workspaceId,
      actorUserId: userId,
      action: "user.registered",
      resourceType: "user",
      resourceId: userId
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        email_verified: user.email_verified,
        is_super_admin: user.is_super_admin
      },
      workspace
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
