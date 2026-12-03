import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { logAuditEvent, mutateDb, readDb } from "@/lib/db";

const InviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "manager", "editor", "viewer"])
});

const UpdateMemberSchema = z.object({
  memberId: z.string().uuid(),
  role: z.enum(["admin", "manager", "editor", "viewer"])
});

export async function GET() {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const db = await readDb();
  const members = db.workspace_members
    .filter((m) => m.workspace_id === access.workspace.id)
    .map((m) => {
      const user = db.users.find((u) => u.id === m.user_id);
      return {
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        email: user?.email ?? "unknown",
        full_name: user?.full_name ?? "Member",
        created_at: m.created_at
      };
    });

  const invitations = db.workspace_invitations.filter(
    (inv) => inv.workspace_id === access.workspace.id && inv.status === "pending"
  );

  return NextResponse.json({ members, invitations });
}

export async function POST(req: Request) {
  const access = await requireWorkspaceAccess("admin");
  if (!access.ok) return access.response;

  const body = await req.json();
  const parsed = InviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email and role required" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const now = new Date().toISOString();

  const result = await mutateDb((db) => {
    const existingUser = db.users.find((u) => u.email.toLowerCase() === email && !u.deleted_at);
    if (existingUser) {
      const alreadyMember = db.workspace_members.find(
        (m) => m.workspace_id === access.workspace.id && m.user_id === existingUser.id
      );
      if (alreadyMember) {
        return { kind: "already_member" as const };
      }
      db.workspace_members.push({
        id: crypto.randomUUID(),
        workspace_id: access.workspace.id,
        user_id: existingUser.id,
        role: parsed.data.role,
        invited_by: access.ctx.user.id,
        created_at: now,
        updated_at: now
      });
      return { kind: "added_existing" as const };
    }

    const invitation = {
      id: crypto.randomUUID(),
      workspace_id: access.workspace.id,
      email,
      role: parsed.data.role,
      token: crypto.randomBytes(24).toString("hex"),
      status: "pending" as const,
      invited_by: access.ctx.user.id,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: now
    };
    db.workspace_invitations.push(invitation);
    return { kind: "invited" as const, invitation };
  });

  if (result.kind === "already_member") {
    return NextResponse.json({ error: "User is already a workspace member" }, { status: 409 });
  }

  await logAuditEvent({
    workspaceId: access.workspace.id,
    actorUserId: access.ctx.user.id,
    action: "workspace.member_invited",
    resourceType: "workspace_member",
    metadata: { email, role: parsed.data.role }
  });

  return NextResponse.json({ ok: true, ...result });
}

export async function PATCH(req: Request) {
  const access = await requireWorkspaceAccess("admin");
  if (!access.ok) return access.response;

  const body = await req.json();
  const parsed = UpdateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid member role update" }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const member = db.workspace_members.find(
      (m) => m.id === parsed.data.memberId && m.workspace_id === access.workspace.id
    );
    if (!member || member.role === "owner") return null;
    member.role = parsed.data.role;
    member.updated_at = new Date().toISOString();
    return member;
  });

  if (!updated) {
    return NextResponse.json({ error: "Member not found or owner role cannot be reassigned" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, member: updated });
}

export async function DELETE(req: Request) {
  const access = await requireWorkspaceAccess("admin");
  if (!access.ok) return access.response;

  const { searchParams } = new URL(req.url);
  const memberId = searchParams.get("memberId");
  const invitationId = searchParams.get("invitationId");

  await mutateDb((db) => {
    if (memberId) {
      db.workspace_members = db.workspace_members.filter(
        (m) => !(m.id === memberId && m.workspace_id === access.workspace.id && m.role !== "owner")
      );
    }
    if (invitationId) {
      db.workspace_invitations = db.workspace_invitations.filter(
        (inv) => !(inv.id === invitationId && inv.workspace_id === access.workspace.id)
      );
    }
  });

  return NextResponse.json({ ok: true });
}
