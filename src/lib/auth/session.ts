import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySessionToken, signSessionToken } from "@/lib/crypto";
import { readDb } from "@/lib/db";
import type { UserRecord, WorkspaceMemberRecord, WorkspaceRecord, WorkspaceRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "creator_os_session";
export const WORKSPACE_COOKIE_NAME = "creator_os_workspace";

export interface AuthContext {
  user: UserRecord;
  workspaces: Array<WorkspaceRecord & { role: WorkspaceRole }>;
  activeWorkspace: (WorkspaceRecord & { role: WorkspaceRole }) | null;
}

const ROLE_WEIGHT: Record<WorkspaceRole, number> = {
  viewer: 1,
  editor: 2,
  manager: 3,
  admin: 4,
  owner: 5
};

export function hasMinimumRole(role: WorkspaceRole, required: WorkspaceRole): boolean {
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[required];
}

export async function setSessionCookies(user: UserRecord, workspaceId?: string) {
  const store = await cookies();
  const isHttps = process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false;
  const token = signSessionToken({
    userId: user.id,
    email: user.email,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  });
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 7 * 24 * 60 * 60
  });
  if (workspaceId) {
    store.set(WORKSPACE_COOKIE_NAME, workspaceId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isHttps,
      maxAge: 30 * 24 * 60 * 60
    });
  }
}

export async function clearSessionCookies() {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
  store.delete(WORKSPACE_COOKIE_NAME);
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  const db = await readDb();
  const user = db.users.find((u) => u.id === verified.userId && !u.deleted_at);
  if (!user) return null;

  const memberships = db.workspace_members.filter((m: WorkspaceMemberRecord) => m.user_id === user.id);
  const workspaces = memberships
    .map((m) => {
      const ws = db.workspaces.find((w) => w.id === m.workspace_id && !w.deleted_at);
      if (!ws) return null;
      return { ...ws, role: m.role };
    })
    .filter((w): w is WorkspaceRecord & { role: WorkspaceRole } => Boolean(w));

  const preferredWsId = store.get(WORKSPACE_COOKIE_NAME)?.value || user.default_workspace_id;
  const activeWorkspace =
    workspaces.find((w) => w.id === preferredWsId) || workspaces[0] || null;

  return { user, workspaces, activeWorkspace };
}

export async function requireWorkspaceAccess(
  minimumRole: WorkspaceRole = "viewer",
  explicitWorkspaceId?: string | null
): Promise<
  | { ok: true; ctx: AuthContext; workspace: WorkspaceRecord & { role: WorkspaceRole } }
  | { ok: false; response: NextResponse }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 })
    };
  }

  const workspace = explicitWorkspaceId
    ? ctx.workspaces.find((w) => w.id === explicitWorkspaceId) ?? null
    : ctx.activeWorkspace;

  if (!workspace) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Workspace not found or access denied" }, { status: 403 })
    };
  }

  if (!hasMinimumRole(workspace.role, minimumRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Requires ${minimumRole} role or higher in this workspace` },
        { status: 403 }
      )
    };
  }

  return { ok: true, ctx, workspace };
}

// Simple in-memory sliding window rate limiter for API routes
const rateBucket = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (rateBucket.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBucket.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBucket.set(key, timestamps);
  return true;
}
