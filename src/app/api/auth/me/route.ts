import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { mutateDb } from "@/lib/db";

const ProfilePatchSchema = z.object({
  full_name: z.string().min(2).max(80).optional(),
  timezone: z.string().min(2).max(60).optional(),
  preferred_theme: z.enum(["dark", "light"]).optional(),
  email_verified: z.boolean().optional()
});

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null, workspaces: [], activeWorkspace: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: ctx.user.id,
      email: ctx.user.email,
      full_name: ctx.user.full_name,
      email_verified: ctx.user.email_verified,
      is_super_admin: ctx.user.is_super_admin,
      timezone: ctx.user.timezone,
      preferred_theme: ctx.user.preferred_theme
    },
    workspaces: ctx.workspaces,
    activeWorkspace: ctx.activeWorkspace
  });
}

export async function PATCH(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = ProfilePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile update" }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const user = db.users.find((u) => u.id === ctx.user.id);
    if (!user) return null;
    if (parsed.data.full_name !== undefined) user.full_name = parsed.data.full_name;
    if (parsed.data.timezone !== undefined) user.timezone = parsed.data.timezone;
    if (parsed.data.preferred_theme !== undefined) user.preferred_theme = parsed.data.preferred_theme;
    if (parsed.data.email_verified !== undefined) user.email_verified = parsed.data.email_verified;
    user.updated_at = new Date().toISOString();
    return user;
  });

  return NextResponse.json({ ok: true, user: updated });
}
